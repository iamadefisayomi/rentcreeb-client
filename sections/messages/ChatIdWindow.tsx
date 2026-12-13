'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';
import { AlertCircle, ArrowLeft, BadgeCheck, Check, CheckCheck, ChevronDown, Clock, Download, FileText, Home, Loader2, MessageCircle, X } from 'lucide-react';
import { getAttachmentUrl, getOlderMessages, markAsSeen, sendAttachment, sendMessage as sendServerMessage } from '@/actions/chat';
import useAlert from '@/hooks/useAlert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useChatStore } from '@/contexts/chatStore';
import type { MessageProps } from '@/types/message';
import MessageInput from './MessageInput';

dayjs.extend(isToday);
dayjs.extend(isYesterday);

type Person = { _id: string; name: string; image: string | null; verified?: boolean };
type Attachment = { name: string; type: string; size: number | null };
type Msg = MessageProps & { _key?: string; pending?: boolean; failed?: boolean; attachmentUrl?: string | null; attachment?: Attachment | null; file?: File; preview?: string };
const fmtSize = (b?: number | null) => (!b ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
const isUrl = (v: unknown) => /^https?:\/\//.test(String(v ?? ''));
export type ConversationPage = {
  messages: MessageProps[]; hasMore: boolean; partner: Person; me: Person;
  context: { title: string | null; href: string | null; kind: string } | null; closed: boolean;
};

/** Two messages belong to the same visual group: same sender, same day, within 5 minutes. */
const joins = (a?: Msg, b?: Msg) =>
  !!a && !!b && a.sender?._id === b.sender?._id && dayjs(a.createdAt).isSame(dayjs(b.createdAt), 'day') &&
  Math.abs(dayjs(b.createdAt).diff(dayjs(a.createdAt), 'minute')) < 5;

/** Bubble corners: the first/last bubble of a group get the round "tail" side, the middle ones are flatter. */
const shape = (mine: boolean, first: boolean, last: boolean) =>
  mine
    ? cn('rounded-2xl', !first && 'rounded-tr-md', last ? 'rounded-br-sm' : 'rounded-br-md')
    : cn('rounded-2xl', !first && 'rounded-tl-md', last ? 'rounded-bl-sm' : 'rounded-bl-md');

const CSS = `
@keyframes cw-pop { from { opacity: 0; transform: translate3d(0, 8px, 0) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes cw-dot { 0%, 60%, 100% { transform: translateY(0); opacity: .45; } 30% { transform: translateY(-4px); opacity: 1; } }
@keyframes cw-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: no-preference) {
  .cw-pop { animation: cw-pop 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .cw-dot { animation: cw-dot 1.1s ease-in-out infinite; }
  .cw-fade { animation: cw-fade 0.2s ease-out both; }
}
`;

/** A conversation: newest messages first load, older ones on scroll, messages appear instantly when sent. */
export default function ChatIdWindow({ chatId, initial }: { chatId: string; initial: ConversationPage }) {
  const { partner, me, context } = initial;
  const [messages, setMessages] = useState<Msg[]>(initial.messages);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const topSentinel = useRef<HTMLDivElement>(null);
  const keepOffset = useRef<number | null>(null); // keep the reading position when older messages are added on top
  const stick = useRef(true); // follow new messages only when the user is at the bottom
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mountedAt] = useState(() => Date.now()); // only messages newer than this get the entrance animation
  const { setAlert } = useAlert();
  const [viewer, setViewer] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const pathname = usePathname();
  const backHref = pathname.split('/').slice(0, -1).join('/') || '/'; // /messages/[id] -> /messages

  const { onMessage, onSeen, onTyping, onUserStatus, joinChat, sendTyping, onlineUsers } = useChatStore();
  const online = onlineUsers.includes(partner._id);

  // Add messages once (polling and sending can both deliver the same one).
  const merge = useCallback((incoming: Msg[]) => setMessages((prev) => {
    const ids = new Set(prev.map((m) => String(m._id)));
    const add = incoming.filter((m) => !ids.has(String(m._id)));
    return add.length ? [...prev, ...add] : prev;
  }), []);

  useEffect(() => {
    joinChat(chatId, me._id);
    void markAsSeen(chatId, me._id);
    const offMessage = onMessage((m: MessageProps) => { if (m.chatId !== chatId) return; merge([m]); setTyping(false); void markAsSeen(chatId, me._id); });
    const offSeen = onSeen(({ chatId: c }: any) => { if (c === chatId) setMessages((prev) => prev.map((m) => (m.sender?._id === me._id ? { ...m, status: 'seen' } as Msg : m))); });
    const offTyping = onTyping(({ chatId: c, user }: any) => {
      if (c !== chatId || user?.id === me._id) return;
      setTyping(true);
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(false), 3000);
    });
    const offStatus = onUserStatus(() => undefined);
    return () => { offMessage?.(); offSeen?.(); offTyping?.(); offStatus?.(); if (typingTimer.current) clearTimeout(typingTimer.current); };
  }, [chatId, me._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scrolling: stay at the bottom for new messages; keep position when older ones are prepended.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (keepOffset.current != null) { el.scrollTop = el.scrollHeight - keepOffset.current; keepOffset.current = null; }
    else if (stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);
  // Keep the typing bubble in view when we are following the conversation.
  useEffect(() => {
    const el = scroller.current;
    if (typing && el && stick.current) el.scrollTop = el.scrollHeight;
  }, [typing]);
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    stick.current = distance < 80;
    setShowJump(distance > 240);
  };
  const jumpToBottom = () => {
    const el = scroller.current;
    if (!el) return;
    stick.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  // Close the photo viewer with Escape.
  useEffect(() => {
    if (!viewer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setViewer(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewer]);

  // Older messages when the top comes into view.
  const loadOlder = useCallback(async () => {
    if (loadingOlder || !hasMore || !messages.length) return;
    setLoadingOlder(true);
    try {
      const oldest = messages.find((m) => !m.pending)?.createdAt;
      if (!oldest) return;
      const res = await getOlderMessages(chatId, new Date(oldest).toISOString(), partner, me);
      const el = scroller.current;
      if (el) keepOffset.current = el.scrollHeight - el.scrollTop;
      setMessages((prev) => { const ids = new Set(prev.map((m) => String(m._id))); return [...(res.messages as unknown as Msg[]).filter((m) => !ids.has(String(m._id))), ...prev]; });
      setHasMore(res.hasMore);
    } finally { setLoadingOlder(false); }
  }, [chatId, hasMore, loadingOlder, messages, partner, me]);
  useEffect(() => {
    const el = topSentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) void loadOlder(); }, { root: scroller.current, rootMargin: '200px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadOlder]);

  // Send: show it at once, then swap in the saved message (or mark it failed with a retry).
  const deliver = async (tempId: string, content: string, file?: File) => {
    try {
      let res: { message: unknown };
      if (file) { const fd = new FormData(); fd.append('file', file); if (content) fd.append('caption', content); res = await sendAttachment(chatId, fd); }
      else res = await sendServerMessage({ chatId, content });
      const saved = { ...(res.message as unknown as Msg), sender: { _id: me._id, name: me.name, image: me.image } } as Msg;
      // Keep the local photo preview so the photo doesn't flash while its link loads, and the same React key so it doesn't re-animate.
      setMessages((prev) => (prev.some((m) => String(m._id) === String(saved._id)) ? prev.filter((m) => m._id !== tempId) : prev.map((m) => (m._id === tempId ? { ...saved, preview: m.preview, _key: m._key ?? String(m._id) } : m))));
    } catch (e) {
      if (file) setAlert(e instanceof Error ? e.message : 'Could not send the file', 'error');
      setMessages((prev) => prev.map((m) => (m._id === tempId ? { ...m, pending: false, failed: true } : m)));
    }
  };
  const handleSend = async (file?: File | null) => {
    const content = text.trim();
    if (!content && !file) return;
    const isImage = !!file?.type.startsWith('image/');
    const tempId = `temp-${Date.now()}`;
    const temp = {
      _id: tempId, chatId, content, messageType: file ? (isImage ? 'image' : 'file') : 'text', status: 'sent',
      ...(file ? { file, attachment: { name: file.name, type: file.type, size: file.size }, preview: isImage ? URL.createObjectURL(file) : undefined } : {}), seenBy: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      sender: { _id: me._id, name: me.name, image: me.image }, receiver: { _id: partner._id, name: partner.name, image: partner.image }, pending: true,
    } as unknown as Msg;
    stick.current = true;
    setMessages((prev) => [...prev, temp]);
    setText('');
    await deliver(tempId, content, file ?? undefined);
  };
  const retry = (m: Msg) => { setMessages((prev) => prev.map((x) => (x._id === m._id ? { ...x, failed: false, pending: true } : x))); void deliver(String(m._id), String(m.content ?? ''), m.file); };
  // Signed links last an hour: files always get a fresh one; photos use theirs (refreshed if it fails to load).
  const openAttachment = async (m: Msg, image: boolean) => {
    if (m.pending) return;
    let url = image ? (m.attachmentUrl ?? null) : null;
    if (!url && m.attachment) {
      setOpening(String(m._id));
      url = await getAttachmentUrl(chatId, String(m._id)).catch(() => null);
      setOpening(null);
    }
    url ??= m.attachmentUrl ?? (isUrl(m.content) ? String(m.content) : null);
    if (!url) return setAlert('This file is no longer available', 'error');
    if (image) setViewer(url); else window.open(url, '_blank', 'noopener,noreferrer');
  };
  const refreshPhoto = async (m: Msg) => {
    if (!m.attachment || m.pending) return;
    const url = await getAttachmentUrl(chatId, String(m._id)).catch(() => null);
    if (url && url !== m.attachmentUrl) setMessages((prev) => prev.map((x) => (x._id === m._id ? { ...x, attachmentUrl: url } : x)));
  };

  const contextPill = context?.title
    ? context.href
      ? <Link href={context.href} className="flex min-w-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-medium text-slate-600 transition-colors hover:bg-primary/10 hover:text-primary"><Home className="size-3 shrink-0" /><span className="truncate">{context.title}</span></Link>
      : <span className="flex min-w-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[10px] text-slate-600"><Home className="size-3 shrink-0" /><span className="truncate">{context.title}</span></span>
    : null;

  return (
    <div className="flex h-full w-full flex-col bg-white">
      <style>{CSS}</style>

      {/* Header */}
      <div className="flex flex-shrink-0 items-center justify-between gap-2 border-b bg-white/90 px-2 py-2.5 backdrop-blur sm:gap-3 sm:p-3">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Link href={backHref} aria-label="Back to messages" className="flex size-9 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 active:scale-95 md:hidden">
            <ArrowLeft className="size-5" />
          </Link>
          <div className="relative shrink-0">
            <Avatar className="size-10">
              <AvatarImage src={partner.image || ''} className="object-cover" />
              <AvatarFallback className="bg-gradient-to-br from-primary to-blue-500 text-xs font-semibold uppercase text-white">{partner.name.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <span aria-hidden className={cn('absolute bottom-0 right-0 size-3 rounded-full border-2 border-white transition-colors', online ? 'bg-emerald-500' : 'bg-slate-300')} />
          </div>
          <div className="min-w-0">
            <h4 className="flex items-center gap-1 truncate text-[13px] font-semibold text-slate-800 sm:text-xs">{partner.name}{partner.verified && <BadgeCheck className="size-3.5 shrink-0 text-primary" />}</h4>
            <p className={cn('text-[11px] transition-colors sm:text-[10px]', typing ? 'font-medium text-primary' : online ? 'text-emerald-600' : 'text-muted-foreground')}>{typing ? 'typing…' : online ? 'online' : 'offline'}</p>
          </div>
        </div>
        {contextPill && <div className="hidden min-w-0 max-w-[45%] sm:flex">{contextPill}</div>}
      </div>

      {/* The listing this chat is about (mobile) */}
      {contextPill && <div className="flex flex-shrink-0 border-b bg-slate-50/80 px-3 py-1.5 sm:hidden">{contextPill}</div>}

      {/* Messages */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scroller}
          onScroll={onScroll}
          className="absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain bg-slate-50 px-3 py-4 sm:p-4"
          style={{ backgroundImage: 'radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px)', backgroundSize: '18px 18px' }}
        >
          <div ref={topSentinel} />
          {loadingOlder && <p className="flex items-center justify-center gap-1.5 py-2 text-[10px] text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Loading earlier messages…</p>}
          {!hasMore && messages.length > 0 && <p className="py-2 text-center text-[10px] text-muted-foreground">Start of your conversation</p>}
          {!messages.length && (
            <div className="mx-auto flex max-w-xs flex-col items-center gap-3 py-14 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"><MessageCircle className="size-6" /></span>
              <p className="text-xs font-semibold text-slate-700">Say hello to {partner.name.split(' ')[0]}</p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">Phone numbers are hidden in enquiry chats to keep you safe.</p>
            </div>
          )}

          {messages.map((m, i) => {
            const mine = m.sender?._id === me._id;
            const day = dayjs(m.createdAt);
            const prev = messages[i - 1];
            const next = messages[i + 1];
            const label = !prev || !day.isSame(dayjs(prev.createdAt), 'day');
            const first = !joins(prev, m);
            const last = !joins(m, next);
            const fresh = new Date(m.createdAt as Date).getTime() > mountedAt - 1000;

            const legacy = !m.attachment && isUrl(m.content) && m.messageType === 'image';
            const photo = m.preview ?? (m.attachment?.type.startsWith('image/') ? m.attachmentUrl : legacy ? String(m.content) : null);
            const caption = legacy ? '' : String(m.content ?? '');
            const corners = shape(mine, first, last);
            const tone = mine
              ? 'bg-gradient-to-br from-primary to-primary/85 text-white shadow-sm shadow-primary/20'
              : 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-100';
            const showMeta = last || m.failed || m.pending;

            return (
              <div key={m._key ?? String(m._id)}>
                {label && (
                  <div className="my-4 flex justify-center">
                    <span className="whitespace-nowrap rounded-full bg-white/90 px-3 py-1 text-[10px] font-medium text-muted-foreground shadow-sm ring-1 ring-slate-100 backdrop-blur">{day.isToday() ? 'Today' : day.isYesterday() ? 'Yesterday' : day.format('D MMMM YYYY')}</span>
                  </div>
                )}
                <div className={cn('flex items-end gap-2', mine && 'flex-row-reverse', first && !label ? 'mt-3' : 'mt-0.5', fresh && 'cw-pop')}>
                  {!mine && (last ? (
                    <Avatar className="size-7 shrink-0 sm:size-6"><AvatarImage src={partner.image || ''} className="object-cover" /><AvatarFallback className="bg-slate-200 text-[9px] uppercase">{partner.name.slice(0, 2)}</AvatarFallback></Avatar>
                  ) : <span aria-hidden className="size-7 shrink-0 sm:size-6" />)}

                  <div className={cn('flex min-w-0 max-w-[82%] flex-col sm:max-w-[75%]', mine && 'items-end')}>
                    {photo ? (
                      <button type="button" onClick={() => openAttachment(m, true)} className={cn('relative overflow-hidden shadow-sm ring-1 ring-black/5 transition-transform active:scale-[0.98]', corners, m.pending && 'opacity-70')} aria-label="Open photo">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photo} alt={m.attachment?.name ?? 'Shared photo'} className="max-h-72 max-w-full object-cover" loading="lazy" onError={() => refreshPhoto(m)} />
                        {m.pending && <span className="absolute inset-0 flex items-center justify-center bg-black/25"><Loader2 className="size-5 animate-spin text-white" /></span>}
                      </button>
                    ) : m.attachment ? (
                      <button type="button" onClick={() => openAttachment(m, false)} disabled={m.pending}
                        className={cn('flex w-full max-w-64 items-center gap-2.5 px-3 py-2.5 text-left transition-transform active:scale-[0.98]', corners, tone, m.pending && 'opacity-70')}>
                        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', mine ? 'bg-white/20' : 'bg-primary/10 text-primary')}>
                          {m.pending || opening === String(m._id) ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] font-medium sm:text-[11px]">{m.attachment.name}</span>
                          <span className={cn('block text-[10px]', mine ? 'text-white/75' : 'text-muted-foreground')}>{[m.attachment.name.split('.').pop()?.toUpperCase(), fmtSize(m.attachment.size)].filter(Boolean).join(' · ')}</span>
                        </span>
                        {!m.pending && <Download className="size-4 shrink-0 opacity-70" />}
                      </button>
                    ) : null}

                    {caption && (
                      <p className={cn('whitespace-pre-wrap break-words px-3.5 py-2 text-[13px] leading-relaxed sm:px-3 sm:text-xs', corners, tone, m.pending && 'opacity-70', (photo || m.attachment) && 'mt-1')}>{caption}</p>
                    )}

                    {showMeta && (
                      <span className="mt-1 flex shrink-0 items-center gap-1 whitespace-nowrap px-1 text-[10px] text-muted-foreground">
                        {day.format('h:mm A')}
                        {mine && (m.failed ? (
                          <button type="button" onClick={() => retry(m)} className="flex items-center gap-0.5 font-medium text-red-600 hover:underline"><AlertCircle className="size-3" /> Not sent · Retry</button>
                        ) : m.pending ? <Clock className="size-3" aria-label="Sending" /> : m.status === 'seen' ? <CheckCheck className="size-3 text-primary" aria-label="Seen" /> : <Check className="size-3" aria-label="Sent" />)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {typing && (
            <div className="cw-pop mt-3 flex items-end gap-2" aria-live="polite">
              <Avatar className="size-7 shrink-0 sm:size-6"><AvatarImage src={partner.image || ''} className="object-cover" /><AvatarFallback className="bg-slate-200 text-[9px] uppercase">{partner.name.slice(0, 2)}</AvatarFallback></Avatar>
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-white px-3.5 py-3 shadow-sm ring-1 ring-slate-100">
                {[0, 1, 2].map((d) => <span key={d} className="cw-dot size-1.5 rounded-full bg-slate-400" style={{ animationDelay: `${d * 150}ms` }} />)}
                <span className="sr-only">{partner.name} is typing</span>
              </div>
            </div>
          )}
        </div>

        {/* Jump to latest */}
        {showJump && (
          <button type="button" onClick={jumpToBottom} aria-label="Scroll to latest message"
            className="cw-fade absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-full border bg-white text-slate-600 shadow-lg transition-all hover:text-primary active:scale-90">
            <ChevronDown className="size-5" />
          </button>
        )}
      </div>

      <div className="flex-shrink-0 border-t bg-white pb-[env(safe-area-inset-bottom)]">
        {initial.closed ? <p className="p-3 text-center text-[11px] text-muted-foreground">This conversation is closed.</p>
          : <MessageInput onSend={handleSend} text={text} setText={setText} onError={(msg) => setAlert(msg, 'error')} onTyping={() => sendTyping(chatId, { id: me._id, name: me.name })} />}
      </div>

      {viewer && (
        <div className="cw-fade fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm" onClick={() => setViewer(null)} role="dialog" aria-modal>
          <button type="button" aria-label="Close" onClick={() => setViewer(null)} className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"><X className="size-5" /></button>
          <a href={viewer} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="absolute right-16 top-[max(1rem,env(safe-area-inset-top))] flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20" aria-label="Open original"><Download className="size-5" /></a>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={viewer} alt="Shared photo" className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}