'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Archive, ArchiveRestore, Bell, BellOff, Check, CheckCheck, Home, Link2, Mail, MailOpen, MessageCircle, MoreHorizontal, Pin, PinOff,
} from 'lucide-react';
import dayjs from 'dayjs';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useChatStore } from '@/contexts/chatStore';
import { markAsSeen } from '@/actions/chat';
import useAlert from '@/hooks/useAlert';
import { getCleanPath } from './_getCleanPath';

// -----------------------------
// Types
// -----------------------------
type ChatUser = {
  _id: string;
  name: string;
  image?: string;
};

type Message = {
  _id: string;
  chatId: string;
  sender: ChatUser;
  receiver: ChatUser;
  content: string;
  createdAt: string;
  status: 'sent' | 'seen';
};

type Chat = {
  _id: string;
  participants: ChatUser[];
  propertyId?: { _id: string; title: string };
  lastMessage?: Message;
  createdAt: string;
};

// -----------------------------
// Per-user chat preferences (saved on this device)
// -----------------------------
type Prefs = { pinned: string[]; muted: string[]; archived: string[]; unread: string[] };
const EMPTY_PREFS: Prefs = { pinned: [], muted: [], archived: [], unread: [] };

function useChatPrefs(userId: string) {
  const key = `rc-chat-prefs:${userId}`;
  const [prefs, setPrefs] = useState<Prefs>(EMPTY_PREFS);
  const loaded = useRef(false);

  useEffect(() => {
    loaded.current = false;
    try {
      const raw = userId ? localStorage.getItem(key) : null;
      setPrefs(raw ? { ...EMPTY_PREFS, ...JSON.parse(raw) } : EMPTY_PREFS);
    } catch { /* storage unavailable */ }
    loaded.current = true;
  }, [key, userId]);

  useEffect(() => {
    if (!loaded.current || !userId) return;
    try { localStorage.setItem(key, JSON.stringify(prefs)); } catch { /* ignore */ }
  }, [prefs, key, userId]);

  const toggle = useCallback((field: keyof Prefs, id: string) => {
    setPrefs((p) => {
      const has = p[field].includes(id);
      const next: Prefs = { ...p, [field]: has ? p[field].filter((x) => x !== id) : [...p[field], id] };
      // Archiving un-pins; pinning brings an archived chat back.
      if (field === 'archived' && !has) next.pinned = next.pinned.filter((x) => x !== id);
      if (field === 'pinned' && !has) next.archived = next.archived.filter((x) => x !== id);
      return next;
    });
  }, []);

  const remove = useCallback((field: keyof Prefs, id: string) => {
    setPrefs((p) => (p[field].includes(id) ? { ...p, [field]: p[field].filter((x) => x !== id) } : p));
  }, []);

  return { prefs, toggle, remove };
}

// -----------------------------
// Helpers
// -----------------------------
/** Short time for the list (like the app): 3:45 PM today, then Yesterday, a weekday, or a date. */
function listTime(at?: string | Date | null) {
  if (!at) return "";
  const d = dayjs(at); const now = dayjs();
  if (d.isSame(now, "day")) return d.format("h:mm A");
  if (d.isSame(now.subtract(1, "day"), "day")) return "Yesterday";
  if (now.diff(d, "day") < 7) return d.format("ddd");
  return d.format("D/M/YY");
}

function previewText(m: Message | undefined, mine: boolean) {
  if (!m) return "Start chatting...";
  const any = m as any;
  const prefix = mine ? "You: " : "";
  if (m.content && !/^https?:\/\//.test(String(m.content))) return prefix + m.content;
  if (any.attachment) return prefix + (any.attachment.type?.startsWith("image/") ? "📷 Photo" : `📎 ${any.attachment.name}`);
  if (any.messageType === "image") return prefix + "📷 Photo";
  return "Start chatting...";
}

// -----------------------------
// Skeleton loader
// -----------------------------
function ChatItemSkeleton() {
  return (
    <div className="flex w-full items-center justify-between gap-3 p-2.5">
      <div className="flex flex-grow items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex w-full flex-col gap-1.5">
          <Skeleton className="h-3 w-28 rounded" />
          <Skeleton className="h-2.5 w-20 rounded" />
          <Skeleton className="h-2.5 w-40 max-w-full rounded" />
        </div>
      </div>
      <Skeleton className="h-2.5 w-8 rounded" />
    </div>
  );
}

// -----------------------------
// Chat item
// -----------------------------
function ChatItem({
  chat,
  currentChatId,
  currentUserId,
  onlineUsers,
  typingUser,
  pinned,
  muted,
  archived,
  unread,
  manualUnread,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onToggleUnread,
  onMarkRead,
  onCopyLink,
}: {
  chat: Chat;
  currentChatId: string;
  currentUserId: string;
  onlineUsers: string[];
  typingUser: { id: string; name: string } | null;
  pinned: boolean;
  muted: boolean;
  archived: boolean;
  unread: boolean; // new message from the other person you haven't seen
  manualUnread: boolean; // you marked it as unread
  onTogglePin: () => void;
  onToggleMute: () => void;
  onToggleArchive: () => void;
  onToggleUnread: () => void;
  onMarkRead: () => void;
  onCopyLink: () => void;
}) {
  // Hooks first: an early return before a hook breaks React's hook order when the participant list changes.
  const pathname = usePathname();
  const otherUser = chat.participants.find(p => p._id !== currentUserId);
  if (!otherUser) return null;

  const property = chat.propertyId;
  const chatId = chat._id;
  const lastMessage = chat.lastMessage;
  const url = getCleanPath(pathname);

  const isActive = currentChatId === chatId;
  const isOnline = onlineUsers.includes(otherUser._id);
  const isTyping = typingUser?.id === otherUser._id;
  const mine = lastMessage?.sender._id === currentUserId;
  const showUnread = unread || manualUnread;

  return (
    <div
      className={cn(
        "group relative flex w-full items-center rounded-xl transition-colors duration-200",
        isActive ? "bg-primary/10" : "hover:bg-slate-50 active:bg-slate-100",
      )}
    >
      {isActive && <span aria-hidden className="absolute inset-y-3 left-0 w-0.5 rounded-full bg-primary" />}

      {/* The row itself is the link; the right-hand column sits on top without blocking taps */}
      <Link href={`${url}/${chatId}`} className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden p-2.5 pr-[4.5rem]">
        <div className="relative shrink-0">
          <Avatar className="size-12 border-2 border-white shadow-sm md:size-12">
            <AvatarImage src={otherUser.image || ""} className="object-cover" />
            <AvatarFallback className="bg-gradient-to-br from-primary to-blue-500 text-sm font-semibold uppercase text-white">
              {otherUser.name.slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <span
            aria-label={isOnline ? "Online" : "Offline"}
            className={cn(
              "absolute bottom-0 right-0 size-3 rounded-full border-2 border-white transition-colors",
              isOnline ? "bg-emerald-500" : "bg-slate-300",
            )}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <h4 className={cn("truncate text-[13px] capitalize text-slate-800 md:text-[12px]", showUnread ? "font-semibold" : "font-medium")}>
              {otherUser.name}
            </h4>
            {pinned && <Pin aria-label="Pinned" className="size-3 shrink-0 -rotate-45 text-primary" />}
            {muted && <BellOff aria-label="Muted" className="size-3 shrink-0 text-slate-400" />}
          </div>

          {property?.title && (
            <p className="flex items-center gap-1 truncate text-[10.5px] font-medium text-primary/80 md:text-[10px]">
              <Home className="size-2.5 shrink-0" />
              <span className="truncate">{property.title}</span>
            </p>
          )}

          <p
            className={cn(
              "truncate text-[12px] md:text-[10.5px]",
              isTyping ? "font-medium text-primary" : showUnread && !muted ? "font-medium text-slate-800" : "text-muted-foreground",
            )}
          >
            {isTyping ? `${typingUser?.name.split(" ")[0]} is typing...` : previewText(lastMessage, !!mine)}
          </p>
        </div>
      </Link>

      {/* Time, status and the ellipsis menu */}
      <div className="pointer-events-none absolute inset-y-2.5 right-2 flex flex-col items-end justify-between">
        <p className={cn("whitespace-nowrap px-1 pt-0.5 text-[10px]", showUnread && !muted ? "font-semibold text-primary" : "text-muted-foreground")}>
          {listTime(lastMessage?.createdAt || chat.createdAt)}
        </p>

        <div className="pointer-events-auto flex items-center gap-0.5">
          {showUnread ? (
            <span aria-label="Unread" className={cn("size-2.5 rounded-full", muted ? "bg-slate-400" : "bg-primary")} />
          ) : mine ? (
            lastMessage?.status === "seen" ? (
              <CheckCheck aria-label="Seen" className="size-3.5 text-primary" />
            ) : (
              <Check aria-label="Sent" className="size-3.5 text-muted-foreground" />
            )
          ) : null}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`More options for ${otherUser.name}`}
                className="flex size-7 items-center justify-center rounded-full text-slate-500 outline-none transition-all duration-200 hover:bg-slate-200/70 hover:text-slate-800 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-primary/40 active:scale-90 data-[state=open]:bg-slate-200/70 data-[state=open]:opacity-100 md:opacity-0 md:group-hover:opacity-100"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl p-1.5">
              {unread || manualUnread ? (
                <DropdownMenuItem onSelect={onMarkRead} className="gap-2 rounded-lg text-xs">
                  <MailOpen className="size-3.5" /> Mark as read
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={onToggleUnread} className="gap-2 rounded-lg text-xs">
                  <Mail className="size-3.5" /> Mark as unread
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={onTogglePin} className="gap-2 rounded-lg text-xs">
                {pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                {pinned ? "Unpin from top" : "Pin to top"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onToggleMute} className="gap-2 rounded-lg text-xs">
                {muted ? <Bell className="size-3.5" /> : <BellOff className="size-3.5" />}
                {muted ? "Unmute" : "Mute"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onCopyLink} className="gap-2 rounded-lg text-xs">
                <Link2 className="size-3.5" /> Copy chat link
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onToggleArchive} className="gap-2 rounded-lg text-xs">
                {archived ? <ArchiveRestore className="size-3.5" /> : <Archive className="size-3.5" />}
                {archived ? "Move back to inbox" : "Archive"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}

// -----------------------------
// Chat list
// -----------------------------
export default function ChatList({
  userChats,
  currentUserId,
  loading = false,
}: {
  userChats: Chat[];
  currentUserId: string;
  loading?: boolean;
}) {
  const pathname = usePathname();
  const currentChatId = pathname.split("/").pop() || "";
  const { setAlert } = useAlert();

  const [chats, setChats] = useState<Chat[]>(userChats);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [showArchived, setShowArchived] = useState(false);
  const { onUserStatus, onlineUsers, setOnlineUsers, onMessage, typingUser } = useChatStore();
  const { prefs, toggle, remove } = useChatPrefs(currentUserId);

  // Keep in step with the search box (the parent passes a filtered list).
  useEffect(() => { setChats(userChats); }, [userChats]);

  // Track online/offline users
  useEffect(() => {
    const onlineSet = new Set(onlineUsers);

    const unsubscribe = onUserStatus(({ userId, status }) => {
      if (status === "online") onlineSet.add(userId);
      else onlineSet.delete(userId);

      setOnlineUsers(Array.from(onlineSet));
    });

    return () => unsubscribe();
  }, [onUserStatus, setOnlineUsers]);

  // Listen for new messages
  useEffect(() => {
    const unsubscribe = onMessage((message: Message) => {
      setChats(prevChats => {
        const idx = prevChats.findIndex(chat => chat._id === message.chatId);
        if (idx === -1) return prevChats;

        const updatedChats = [...prevChats];
        updatedChats[idx] = { ...updatedChats[idx], lastMessage: message };

        // Move chat to top
        const [chat] = updatedChats.splice(idx, 1);
        updatedChats.unshift(chat);

        return updatedChats;
      });
    });

    return () => unsubscribe();
  }, [onMessage]);

  // Opening a chat clears a manual "unread" flag.
  useEffect(() => {
    if (currentChatId && prefs.unread.includes(currentChatId)) remove("unread", currentChatId);
  }, [currentChatId, prefs.unread, remove]);

  const isUnread = useCallback((c: Chat) => {
    const m = c.lastMessage;
    return !!m && m.sender?._id !== currentUserId && m.status !== "seen" && c._id !== currentChatId;
  }, [currentUserId, currentChatId]);

  const markRead = (c: Chat) => {
    remove("unread", c._id);
    if (c.lastMessage && c.lastMessage.status !== "seen") {
      setChats((prev) => prev.map((x) => (x._id === c._id && x.lastMessage ? { ...x, lastMessage: { ...x.lastMessage, status: "seen" } } : x)));
      void markAsSeen(c._id, currentUserId);
    }
  };

  const copyLink = async (c: Chat) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${getCleanPath(pathname)}/${c._id}`);
      setAlert("Chat link copied", "success");
    } catch {
      setAlert("Could not copy the link", "error");
    }
  };

  const { visible, unreadCount, archivedCount } = useMemo(() => {
    const live = chats.filter((c) => !prefs.archived.includes(c._id));
    const unreadCount = live.filter((c) => isUnread(c) || prefs.unread.includes(c._id)).length;
    const archivedCount = chats.length - live.length;
    const base = showArchived ? chats.filter((c) => prefs.archived.includes(c._id)) : live;
    const list = filter === "unread" && !showArchived ? base.filter((c) => isUnread(c) || prefs.unread.includes(c._id)) : base;
    // Pinned chats first, otherwise the original (latest first) order.
    const visible = [...list.filter((c) => prefs.pinned.includes(c._id)), ...list.filter((c) => !prefs.pinned.includes(c._id))];
    return { visible, unreadCount, archivedCount };
  }, [chats, prefs, filter, showArchived, isUnread]);

  return (
    <div className="flex min-h-0 w-full flex-grow flex-col gap-2">
      {/* Filters */}
      {!loading && chats.length > 0 && (
        <div className="flex items-center gap-1.5 px-1">
          {showArchived ? (
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-200"
            >
              ← Back to inbox
            </button>
          ) : (
            (["all", "unread"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium capitalize transition-all duration-200 active:scale-95",
                  filter === f ? "bg-primary text-white shadow-sm shadow-primary/30" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                )}
              >
                {f}
                {f === "unread" && unreadCount > 0 && (
                  <span className={cn("rounded-full px-1.5 text-[10px] leading-4", filter === f ? "bg-white/25" : "bg-primary/15 text-primary")}>{unreadCount}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}

      {/* List */}
      <div className="flex w-full flex-grow flex-col gap-0.5 overflow-y-auto overscroll-contain">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <ChatItemSkeleton key={i} />)
        ) : visible.length === 0 ? (
          <div className="mx-auto flex max-w-[220px] flex-col items-center gap-2 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"><MessageCircle className="size-5" /></span>
            <p className="text-xs font-semibold text-slate-700">
              {showArchived ? "No archived chats" : filter === "unread" ? "You're all caught up" : "No conversations yet"}
            </p>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {showArchived
                ? "Chats you archive will appear here."
                : filter === "unread"
                  ? "No unread messages right now."
                  : "When you message a landlord, agent or artisan, your chats will show up here."}
            </p>
          </div>
        ) : (
          visible.map((chat) => (
            <ChatItem
              key={chat._id}
              chat={chat}
              currentChatId={currentChatId}
              currentUserId={currentUserId}
              onlineUsers={onlineUsers}
              typingUser={typingUser ? { id: typingUser.id, name: typingUser.name || "Unknown" } : null}
              pinned={prefs.pinned.includes(chat._id)}
              muted={prefs.muted.includes(chat._id)}
              archived={prefs.archived.includes(chat._id)}
              unread={isUnread(chat)}
              manualUnread={prefs.unread.includes(chat._id)}
              onTogglePin={() => toggle("pinned", chat._id)}
              onToggleMute={() => toggle("muted", chat._id)}
              onToggleArchive={() => toggle("archived", chat._id)}
              onToggleUnread={() => toggle("unread", chat._id)}
              onMarkRead={() => markRead(chat)}
              onCopyLink={() => copyLink(chat)}
            />
          ))
        )}
      </div>

      {/* Archived entry */}
      {!loading && !showArchived && archivedCount > 0 && (
        <button
          type="button"
          onClick={() => setShowArchived(true)}
          className="flex items-center gap-2 border-t px-3 py-3 text-left text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-primary"
        >
          <Archive className="size-3.5" /> Archived
          <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">{archivedCount}</span>
        </button>
      )}
    </div>
  );
}