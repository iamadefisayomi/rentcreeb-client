import { create } from 'zustand';
import { toWebMessage } from '@/lib/adapters';

/**
 * Live chat updates. The website used its own socket.io server; chats now live in the RentCreeb backend (shared
 * with the app), so this store polls the backend through /api/rc/* and emits the same events the components
 * already listen to: newMessage, userTyping, messageSeen, userStatus, onlineUsers and unread:updated.
 * Messages you send are added by the chat window itself, so only other people's messages are emitted.
 */
type TypingUser = { id: string; name?: string };
type Handler = (data: any) => void;

/** Minimal socket.io-like emitter so `socket.on(...)` / `socket.off(...)` keep working. */
class PollingSocket {
  id = `poll-${Math.random().toString(36).slice(2, 8)}`;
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
  socket: PollingSocket | null;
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

export const useSocketStore = create<State>((set, getState) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let me: { id: string; name: string; image: string | null } | null = null;
  let activeChat: string | null = null;
  const lastSeen = new Map<string, string>(); // conversation id → newest message id seen by this tab
  const ownSeen = new Map<string, boolean>(); // conversation id → my latest message already read?
  let unreadKey = '';
  let lastTypingSent = 0;
  let stopped = false;
  let tickNo = 0;
  let conversationsCache: any[] = [];

  async function tick() {
    const socket = getState().socket;
    if (!socket || stopped) return;
    try {
      if (!me) {
        const s = await fetch('/api/auth/get-session', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
        if (!s?.user) return schedule(30_000); // signed out: check again later
        me = { id: s.user.id, name: s.user.name, image: s.user.image };
      }
      // With a chat open, the list (badges, other chats) refreshes every 4th tick; the open chat every tick.
      tickNo++;
      const refreshList = !activeChat || tickNo % 4 === 1 || !conversationsCache.length;
      const conversations: any[] = refreshList ? (((await get('conversations')) ?? {}).conversations ?? []) : conversationsCache;
      if (refreshList) conversationsCache = conversations;

      // Unread badge / toasts.
      const unread = conversations.filter((c: any) => c.unreadCount > 0 && c.id !== activeChat)
        .map((c: any) => ({ _id: { chatId: c.id, sender: c.other?.id ?? 'support' }, chatId: c.id, count: c.unreadCount, senderName: nameOf(c.other), senderId: c.other?.id ?? 'support' }));
      const key = JSON.stringify(unread.map((u: any) => [u.chatId, u.count]));
      if (key !== unreadKey) { unreadKey = key; socket.dispatch('unread:updated', unread); }

      for (const c of refreshList ? conversations : []) {
        const last = c.lastMessage;
        if (!last) continue;
        const known = lastSeen.get(c.id);
        lastSeen.set(c.id, last.id);
        if (!known || known === last.id) continue; // first look, or nothing new
        const other = { _id: c.other?.id ?? 'support', name: nameOf(c.other), image: c.other?.avatar_url ?? null };
        const people = { [me.id]: { _id: me.id, name: me.name, image: me.image }, [other._id]: other };
        if (c.id === activeChat) continue; // the open chat is handled below with every new message
        if (last.sender_id !== me.id) socket.dispatch('newMessage', toWebMessage(last, c.id, people, me.id));
      }

      // The open chat: every new message from the other person, typing, online status and read receipts.
      if (activeChat) {
        const chatId = activeChat;
        const conv = conversations.find((c: any) => c.id === chatId);
        const other = { _id: conv?.other?.id ?? 'support', name: nameOf(conv?.other), image: conv?.other?.avatar_url ?? null };
        const people = { [me.id]: { _id: me.id, name: me.name, image: me.image }, [other._id]: other };
        const [{ messages = [] } = {}, activity] = await Promise.all([get(`conversations/${chatId}/messages?limit=20`), get(`conversations/${chatId}/activity`).catch(() => null)]);
        const cursor = activeCursor.get(chatId);
        const newestFirst = messages as any[];
        if (cursor) {
          const fresh = [];
          for (const m of newestFirst) { if (m.id === cursor) break; fresh.push(m); }
          for (const m of fresh.reverse()) if (m.sender_id !== me.id) socket.dispatch('newMessage', toWebMessage(m, chatId, people, me.id));
        }
        if (newestFirst[0]) activeCursor.set(chatId, newestFirst[0].id);
        const mineLatest = newestFirst.find((m) => m.sender_id === me!.id);
        const read = !!mineLatest?.read_at;
        if (read && ownSeen.get(chatId) === false) socket.dispatch('messageSeen', { chatId, userId: other._id });
        ownSeen.set(chatId, read);
        if (activity?.visible) {
          if (activity.typing) { const u = { id: other._id, name: other.name }; set({ typingUser: u }); socket.dispatch('userTyping', { chatId, user: u }); }
          const online = getState().onlineUsers;
          const isOn = online.includes(other._id);
          if (activity.online && !isOn) { set({ onlineUsers: [...online, other._id] }); socket.dispatch('userStatus', { userId: other._id, status: 'online' }); socket.dispatch('onlineUsers', getState().onlineUsers); }
          if (!activity.online && isOn) { set({ onlineUsers: online.filter((id) => id !== other._id) }); socket.dispatch('userStatus', { userId: other._id, status: 'offline' }); socket.dispatch('onlineUsers', getState().onlineUsers); }
        }
      }
      schedule(activeChat ? 2500 : 8000);
    } catch (e: any) {
      if (e?.status === 401) { me = null; return schedule(30_000); }
      schedule(15_000);
    }
  }
  const activeCursor = new Map<string, string>();
  function schedule(ms: number) {
    if (timer) clearTimeout(timer);
    if (stopped) return;
    timer = setTimeout(() => { if (typeof document !== 'undefined' && document.hidden) return schedule(ms); void tick(); }, ms);
  }

  onEmit = (event, data) => {
    if (event === 'joinChat' && data?.chatId) { activeChat = data.chatId; activeCursor.delete(data.chatId); ownSeen.delete(data.chatId); tickNo = 0; schedule(500); }
    if (event === 'userTyping' && data?.chatId && Date.now() - lastTypingSent > 2000) { lastTypingSent = Date.now(); void post(`conversations/${data.chatId}/typing`, { typing: true }); }
  };

  return {
    socket: null,
    connect: () => {
      if (getState().socket) return;
      stopped = false;
      const socket = new PollingSocket();
      set({ socket });
      schedule(300);
    },
    disconnect: () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      getState().socket?.disconnect();
      activeChat = null;
      set({ socket: null });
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
