import { create } from 'zustand';
import { toWebMessage } from '@/lib/adapters';
import type { Unsub } from '@/lib/realtime';

/**
 * The Supabase Realtime client is loaded only once a signed-in user is found, so visitors who aren't signed in never
 * download it. Subscriptions made before it has loaded start as soon as it arrives.
 */
type RT = typeof import('@/lib/realtime');
let rtModule: Promise<RT> | null = null;
const loadRealtime = () => (rtModule ??= import('@/lib/realtime'));
function lazySub(make: (m: RT) => Unsub): Unsub {
  let off: Unsub | null = null; let closed = false;
  loadRealtime().then((m) => { if (!closed) off = make(m); }).catch(() => undefined);
  return () => { closed = true; off?.(); };
}
type Typing = { send: (typing: boolean) => void; unsubscribe: () => void };
function lazyTyping(make: (m: RT) => Typing): Typing {
  let t: Typing | null = null; let closed = false;
  loadRealtime().then((m) => { if (!closed) t = make(m); }).catch(() => undefined);
  return { send: (v) => t?.send(v), unsubscribe: () => { closed = true; t?.unsubscribe(); } };
}

/**
 * Live chat for the website, the same as the app: Supabase Realtime delivers new messages, read receipts and
 * typing instantly. The store emits the events the chat components listen to (newMessage, userTyping,
 * messageSeen, userStatus, onlineUsers, unread:updated). Polling the backend through /api/rc/* stays as a
 * fallback: fast while Realtime is down, and a slow background check (online status, list) while it is up.
 * Messages you send are added by the chat window itself, so only other people's messages are emitted.
 */
type TypingUser = { id: string; name?: string };
type Handler = (data: any) => void;

/** Minimal socket.io-like emitter so `socket.on(...)` / `socket.off(...)` keep working. */
class ChatSocket {
  id = `rt-${Math.random().toString(36).slice(2, 8)}`;
  connected = true;
  private handlers = new Map<string, Set<Handler>>();
  on(event: string, cb: Handler) { if (!this.handlers.has(event)) this.handlers.set(event, new Set()); this.handlers.get(event)!.add(cb); return this; }
  off(event: string, cb?: Handler) { if (cb) this.handlers.get(event)?.delete(cb); else this.handlers.delete(event); return this; }
  dispatch(event: string, data: any) { this.handlers.get(event)?.forEach((h) => { try { h(data); } catch (e) { console.error(e); } }); }
  emit(event: string, data: any) { onEmit?.(event, data); return this; }
  disconnect() { this.connected = false; this.handlers.clear(); }
}
let onEmit: ((event: string, data: any) => void) | null = null;

const get = async (path: string) => {
  const r = await fetch(`/api/rc/${path}`, { cache: 'no-store', credentials: 'same-origin' });
  if (!r.ok) throw Object.assign(new Error(`poll ${r.status}`), { status: r.status });
  return r.status === 204 ? null : r.json();
};
const post = (path: string, body: unknown) => fetch(`/api/rc/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' }).catch(() => undefined);
const nameOf = (p: any) => (p ? [p.first_name, p.last_name].filter(Boolean).join(' ') || 'RentCreeb' : 'RentCreeb Support');

type State = {
  socket: ChatSocket | null;
  /** true while Supabase Realtime is connected (messages arrive instantly). */
  live: boolean;
  connect: () => void;
  disconnect: () => void;
  joinChat: (chatId: string, userId?: string) => void;
  sendMessage: (msg: any) => void;
  sendTyping: (chatId: string, user: TypingUser) => void;
  onMessage: (cb: (msg: any) => void) => () => void;
  onTyping: (cb: (data: { chatId: string; user: TypingUser }) => void) => () => void;
  onSeen: (cb: (data: { chatId: string; userId: string }) => void) => () => void;
  onOnlineUsers: (cb: (users: string[]) => void) => () => void;
  onUserStatus: (cb: (data: { userId: string; status: 'online' | 'offline' }) => void) => () => void;
  onlineUsers: string[];
  typingUser: TypingUser | null;
  setOnlineUsers: (ids: string[]) => void;
  setTypingUser: (user: TypingUser | null) => void;
  clearTypingUser: () => void;
};

export const useChatStore = create<State>((set, getState) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let me: { id: string; name: string; image: string | null } | null = null;
  let activeChat: string | null = null;
  const lastSeen = new Map<string, string>(); // conversation id → newest message id this tab knows about
  const ownSeen = new Map<string, boolean>(); // conversation id → my latest message already read?
  const activeCursor = new Map<string, string>();
  let unreadKey = '';
  let lastTypingSent = 0;
  let stopped = false;
  let tickNo = 0;
  let conversationsCache: any[] = [];

  // Realtime subscriptions.
  let inboxUnsub: Unsub | null = null;
  let chatUnsubs: Unsub[] = [];
  let typing: Typing | null = null;
  let inboxLive = false;
  let listTimer: ReturnType<typeof setTimeout> | null = null;

  const peopleFor = (chatId: string) => {
    const conv = conversationsCache.find((c: any) => c.id === chatId);
    const other = { _id: conv?.other?.id ?? 'support', name: nameOf(conv?.other), image: conv?.other?.avatar_url ?? null };
    return { other, people: { [me!.id]: { _id: me!.id, name: me!.name, image: me!.image }, [other._id]: other } as Record<string, any> };
  };

  /** Fetch the conversation list and publish unread counts (and new-message toasts when polling). */
  async function refreshList(emitNew: boolean) {
    const socket = getState().socket;
    if (!socket || !me) return;
    const conversations: any[] = ((await get('conversations')) ?? {}).conversations ?? [];
    conversationsCache = conversations;
    const unread = conversations.filter((c: any) => c.unreadCount > 0 && c.id !== activeChat)
      .map((c: any) => ({ _id: { chatId: c.id, sender: c.other?.id ?? 'support' }, chatId: c.id, count: c.unreadCount, senderName: nameOf(c.other), senderId: c.other?.id ?? 'support' }));
    const key = JSON.stringify(unread.map((u: any) => [u.chatId, u.count]));
    if (key !== unreadKey) { unreadKey = key; socket.dispatch('unread:updated', unread); }
    for (const c of conversations) {
      const last = c.lastMessage;
      if (!last) continue;
      const known = lastSeen.get(c.id);
      lastSeen.set(c.id, last.id);
      const missed = !!known && known !== last.id && last.sender_id !== me.id;
      // "Subscribed" but this message never came over Realtime: it isn't really delivering, so poll instead.
      if (missed && inboxLive) { inboxLive = false; set({ live: false }); emitNew = true; schedule(500); }
      if (!emitNew || !known || known === last.id || c.id === activeChat) continue;
      if (last.sender_id !== me.id) socket.dispatch('newMessage', toWebMessage(last, c.id, peopleFor(c.id).people, me.id));
    }
  }
  /** Several messages can arrive together: refresh the list once. */
  const refreshListSoon = () => { if (listTimer) clearTimeout(listTimer); listTimer = setTimeout(() => { void refreshList(false).catch(() => {}); }, 400); };

  /** A new message from Realtime (RLS: only my conversations). */
  async function onRealtimeInsert(row: any) {
    const socket = getState().socket;
    if (!socket || !me || !row?.conversation_id) return;
    const chatId = row.conversation_id as string;
    if (lastSeen.get(chatId) === row.id) return;
    lastSeen.set(chatId, row.id);
    if (chatId === activeChat) activeCursor.set(chatId, row.id);
    if (row.sender_id === me.id) { refreshListSoon(); return; } // mine: the chat window shows it already
    if (!conversationsCache.some((c: any) => c.id === chatId)) await refreshList(false).catch(() => {}); // a new conversation
    let m = row;
    // Private attachments arrive as a storage path; get the message with its signed link.
    if (row.attachment_path && !row.attachment_url) m = (await get(`conversations/${chatId}/messages/${row.id}`).catch(() => null))?.message ?? row;
    socket.dispatch('newMessage', toWebMessage(m, chatId, peopleFor(chatId).people, me.id));
    if (chatId === activeChat) { set({ typingUser: null }); } else refreshListSoon();
  }

  function startInbox() {
    if (inboxUnsub || !me) return;
    const myId = me.id;
    inboxUnsub = lazySub((rt) => rt.subscribeInbox(myId, (row) => { void onRealtimeInsert(row); }, (ok) => {
      const was = inboxLive;
      inboxLive = ok;
      set({ live: ok });
      // Reconnected: catch up on anything missed while disconnected, then go back to the slow check.
      if (ok && !was) { tickNo = 0; schedule(200); }
      if (!ok && was) schedule(1000);
    }));
  }

  /** Realtime for the open chat: read receipts and typing. */
  function joinRealtimeChat(chatId: string) {
    chatUnsubs.forEach((u) => u()); chatUnsubs = [];
    typing?.unsubscribe(); typing = null;
    if (!me) return;
    const myId = me.id;
    chatUnsubs.push(lazySub((rt) => rt.subscribeMessageUpdates(chatId, (row) => {
      if (row?.sender_id === myId && row?.read_at) {
        const { other } = peopleFor(chatId);
        ownSeen.set(chatId, true);
        getState().socket?.dispatch('messageSeen', { chatId, userId: other._id });
      }
    })));
    typing = lazyTyping((rt) => rt.typingChannel(chatId, myId, (isTyping) => {
      if (!isTyping) return;
      const { other } = peopleFor(chatId);
      const u = { id: other._id, name: other.name };
      set({ typingUser: u });
      getState().socket?.dispatch('userTyping', { chatId, user: u });
    }));
  }

  async function tick() {
    const socket = getState().socket;
    if (!socket || stopped) return;
    try {
      if (!me) {
        const s = await fetch('/api/auth/get-session', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
        if (!s?.user) return schedule(30_000); // signed out: check again later
        me = { id: s.user.id, name: s.user.name, image: s.user.image };
        startInbox();
        if (activeChat) joinRealtimeChat(activeChat);
      }
      tickNo++;
      // Realtime up: the list is refreshed by events, so only an occasional check here.
      // Realtime down: with a chat open, the list every 4th tick and the open chat every tick.
      const refresh = inboxLive ? tickNo % 2 === 1 || !conversationsCache.length : !activeChat || tickNo % 4 === 1 || !conversationsCache.length;
      if (refresh) await refreshList(!inboxLive);

      if (activeChat) {
        const chatId = activeChat;
        const { other, people } = peopleFor(chatId);
        const [page, activity] = await Promise.all([
          inboxLive ? Promise.resolve(null) : get(`conversations/${chatId}/messages?limit=20`),
          get(`conversations/${chatId}/activity`).catch(() => null),
        ]);
        if (page) {
          const newestFirst = (page.messages ?? []) as any[];
          const cursor = activeCursor.get(chatId);
          if (cursor) {
            const fresh = [];
            for (const m of newestFirst) { if (m.id === cursor) break; fresh.push(m); }
            for (const m of fresh.reverse()) if (m.sender_id !== me.id) socket.dispatch('newMessage', toWebMessage(m, chatId, people, me.id));
          }
          if (newestFirst[0]) { activeCursor.set(chatId, newestFirst[0].id); lastSeen.set(chatId, newestFirst[0].id); }
          const mineLatest = newestFirst.find((m) => m.sender_id === me!.id);
          const read = !!mineLatest?.read_at;
          if (read && ownSeen.get(chatId) === false) socket.dispatch('messageSeen', { chatId, userId: other._id });
          ownSeen.set(chatId, read);
        }
        if (activity?.visible) {
          if (activity.typing && !inboxLive) { const u = { id: other._id, name: other.name }; set({ typingUser: u }); socket.dispatch('userTyping', { chatId, user: u }); }
          const online = getState().onlineUsers;
          const isOn = online.includes(other._id);
          if (activity.online && !isOn) { set({ onlineUsers: [...online, other._id] }); socket.dispatch('userStatus', { userId: other._id, status: 'online' }); socket.dispatch('onlineUsers', getState().onlineUsers); }
          if (!activity.online && isOn) { set({ onlineUsers: online.filter((id) => id !== other._id) }); socket.dispatch('userStatus', { userId: other._id, status: 'offline' }); socket.dispatch('onlineUsers', getState().onlineUsers); }
        }
      }
      schedule(inboxLive ? (activeChat ? 15_000 : 45_000) : activeChat ? 2500 : 8000);
    } catch (e: any) {
      if (e?.status === 401) { me = null; return schedule(30_000); }
      schedule(15_000);
    }
  }
  function schedule(ms: number) {
    if (timer) clearTimeout(timer);
    if (stopped) return;
    timer = setTimeout(() => { if (typeof document !== 'undefined' && document.hidden) return schedule(ms); void tick(); }, ms);
  }

  onEmit = (event, data) => {
    if (event === 'joinChat' && data?.chatId) {
      if (activeChat !== data.chatId) { activeChat = data.chatId; if (me) joinRealtimeChat(data.chatId); }
      activeCursor.delete(data.chatId); ownSeen.delete(data.chatId); tickNo = 0; schedule(300);
    }
    if (event === 'userTyping' && data?.chatId && Date.now() - lastTypingSent > 2000) {
      lastTypingSent = Date.now();
      typing?.send(true); // instant, to the app and other website tabs
      void post(`conversations/${data.chatId}/typing`, { typing: true }); // for anyone still on polling
    }
  };

  return {
    socket: null,
    live: false,
    connect: () => {
      if (getState().socket) return;
      stopped = false;
      const socket = new ChatSocket();
      set({ socket });
      schedule(300);
    },
    disconnect: () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      if (listTimer) clearTimeout(listTimer);
      inboxUnsub?.(); inboxUnsub = null; inboxLive = false;
      chatUnsubs.forEach((u) => u()); chatUnsubs = [];
      typing?.unsubscribe(); typing = null;
      // Only if it was ever loaded (signed-out visitors never download the Realtime client).
      if (rtModule) void rtModule.then((m) => m.stopRealtime()).catch(() => undefined);
      getState().socket?.disconnect();
      activeChat = null; me = null;
      set({ socket: null, live: false });
    },
    onlineUsers: [],
    typingUser: null,
    setOnlineUsers: (ids) => set({ onlineUsers: ids }),
    setTypingUser: (user) => set({ typingUser: user }),
    clearTypingUser: () => set({ typingUser: null }),
    joinChat: (chatId, userId) => getState().socket?.emit('joinChat', { chatId, userId }),
    // The chat window already shows what you send, and the backend notifies the other person.
    sendMessage: () => undefined,
    sendTyping: (chatId, user) => getState().socket?.emit('userTyping', { chatId, user }),
    onMessage: (cb) => { const s = getState().socket; if (!s) return () => {}; s.on('newMessage', cb); return () => s.off('newMessage', cb); },
    onTyping: (cb) => { const s = getState().socket; if (!s) return () => {}; s.on('userTyping', cb); return () => s.off('userTyping', cb); },
    onSeen: (cb) => { const s = getState().socket; if (!s) return () => {}; s.on('messageSeen', cb); return () => s.off('messageSeen', cb); },
    onOnlineUsers: (cb) => { const s = getState().socket; if (!s) return () => {}; s.on('onlineUsers', cb); return () => s.off('onlineUsers', cb); },
    onUserStatus: (cb) => { const s = getState().socket; if (!s) return () => {}; s.on('userStatus', cb); return () => s.off('userStatus', cb); },
  };
});
