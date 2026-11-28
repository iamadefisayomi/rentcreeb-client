'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';
import { AlertCircle, BadgeCheck, Check, CheckCheck, Clock, Download, FileText, Home, Loader2, X } from 'lucide-react';
import { getAttachmentUrl, getOlderMessages, markAsSeen, sendAttachment, sendMessage as sendServerMessage } from '@/actions/chat';
import useAlert from '@/hooks/useAlert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useSocketStore } from '@/contexts/socketStore';
import type { MessageProps } from '@/server/schema/Message';
import MessageInput from './MessageInput';

dayjs.extend(isToday);
dayjs.extend(isYesterday);

type Person = { _id: string; name: string; image: string | null; verified?: boolean };
type Attachment = { name: string; type: string; size: number | null };
type Msg = MessageProps & { pending?: boolean; failed?: boolean; attachmentUrl?: string | null; attachment?: Attachment | null; file?: File; preview?: string };
const fmtSize = (b?: number | null) => (!b ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
const isUrl = (v: unknown) => /^https?:\/\//.test(String(v ?? ''));
export type ConversationPage = {
  messages: MessageProps[]; hasMore: boolean; partner: Person; me: Person;
  context: { title: string | null; href: string | null; kind: string } | null; closed: boolean;
};

/** A conversation: newest messages first load, older ones on scroll, messages appear instantly when sent. */
export default function ChatIdWindow({ chatId, initial }: { chatId: string; initial: ConversationPage }) {
  const { partner, me, context } = initial;
  const [messages, setMessages] = useState<Msg[]>(initial.messages);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const topSentinel = useRef<HTMLDivElement>(null);
  const keepOffset = useRef<number | null>(null); // keep the reading position when older messages are added on top
  const stick = useRef(true); // follow new messages only when the user is at the bottom
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { setAlert } = useAlert();
  const [viewer, setViewer] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  const { onMessage, onSeen, onTyping, onUserStatus, joinChat, sendTyping, onlineUsers } = useSocketStore();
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
  const onScroll = () => { const el = scroller.current; if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; };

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
      // Keep the local photo preview so the photo doesn't flash while its link loads.
      setMessages((prev) => (prev.some((m) => String(m._id) === String(saved._id)) ? prev.filter((m) => m._id !== tempId) : prev.map((m) => (m._id === tempId ? { ...saved, preview: m.preview } : m))));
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

  return (
    <div className="flex h-full w-full flex-col">
      {/* Header */}
      <div className="flex flex-shrink-0 items-center justify-between gap-3 border-b bg-white p-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar className="size-10">
            <AvatarImage src={partner.image || ''} className="object-cover" />
            <AvatarFallback className="text-xs uppercase">{partner.name.slice(0, 2)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h4 className="flex items-center gap-1 truncate text-xs font-semibold text-slate-800">{partner.name}{partner.verified && <BadgeCheck className="size-3.5 text-primary" />}</h4>
            <p className={cn('text-[10px]', typing ? 'text-primary' : 'text-muted-foreground')}>{typing ? 'typing…' : online ? 'online' : 'offline'}</p>
          </div>
        </div>
        {context?.title && (context.href ? (
          <Link href={context.href} className="flex min-w-0 items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-[10px] text-slate-600 hover:bg-slate-100"><Home className="size-3 shrink-0" /><span className="truncate">{context.title}</span></Link>
        ) : <span className="truncate text-[10px] text-muted-foreground">{context.title}</span>)}
      </div>

      {/* Messages */}
      <div ref={scroller} onScroll={onScroll} className="flex-1 space-y-2 overflow-y-auto overflow-x-hidden bg-gray-50 p-4">
        <div ref={topSentinel} />
        {loadingOlder && <p className="flex items-center justify-center gap-1.5 py-1 text-[10px] text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Loading earlier messages…</p>}
        {!hasMore && messages.length > 0 && <p className="py-1 text-center text-[10px] text-muted-foreground">Start of your conversation</p>}
        {!messages.length && <p className="py-10 text-center text-[11px] text-muted-foreground">Say hello to {partner.name.split(' ')[0]}. Phone numbers are hidden in enquiry chats to keep you safe.</p>}
        {messages.map((m, i) => {
          const mine = m.sender?._id === me._id;
          const day = dayjs(m.createdAt);
          const prev = messages[i - 1];
          const label = !prev || !day.isSame(dayjs(prev.createdAt), 'day');
          return (
            <div key={String(m._id)}>
              {label && (
                <div className="my-3 flex justify-center">
                  <span className="whitespace-nowrap rounded-full bg-white px-3 py-1 text-[10px] font-medium text-muted-foreground shadow-sm">{day.isToday() ? 'Today' : day.isYesterday() ? 'Yesterday' : day.format('D MMMM YYYY')}</span>
                </div>
              )}
              <div className={cn('flex items-end gap-2', mine && 'flex-row-reverse')}>
                {!mine && (
                  <Avatar className="size-6"><AvatarImage src={partner.image || ''} /><AvatarFallback className="text-[9px] uppercase">{partner.name.slice(0, 2)}</AvatarFallback></Avatar>
                )}
                <div className={cn('flex min-w-0 max-w-[75%] flex-col', mine && 'items-end')}>
                  {(() => {
                    const legacy = !m.attachment && isUrl(m.content) && m.messageType === 'image';
                    const photo = m.preview ?? (m.attachment?.type.startsWith('image/') ? m.attachmentUrl : legacy ? String(m.content) : null);
                    const caption = legacy ? '' : String(m.content ?? '');
                    const bubble = cn('whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-xs shadow-sm', mine ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm bg-white text-slate-800', m.pending && 'opacity-70');
                    return (
                      <>
                        {photo ? (
                          <button type="button" onClick={() => openAttachment(m, true)} className={cn('relative overflow-hidden rounded-xl', m.pending && 'opacity-70')} aria-label="Open photo">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={photo} alt={m.attachment?.name ?? 'Shared photo'} className="max-h-64 max-w-full object-cover" loading="lazy" onError={() => refreshPhoto(m)} />
                            {m.pending && <span className="absolute inset-0 flex items-center justify-center bg-black/20"><Loader2 className="size-5 animate-spin text-white" /></span>}
                          </button>
                        ) : m.attachment ? (
                          <button type="button" onClick={() => openAttachment(m, false)} disabled={m.pending}
                            className={cn('flex max-w-64 items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left shadow-sm', mine ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm bg-white text-slate-800', m.pending && 'opacity-70')}>
                            <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', mine ? 'bg-white/20' : 'bg-primary/10 text-primary')}>
                              {m.pending || opening === String(m._id) ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[11px] font-medium">{m.attachment.name}</span>
                              <span className={cn('block text-[10px]', mine ? 'text-white/75' : 'text-muted-foreground')}>{[m.attachment.name.split('.').pop()?.toUpperCase(), fmtSize(m.attachment.size)].filter(Boolean).join(' · ')}</span>
                            </span>
                            {!m.pending && <Download className="size-3.5 shrink-0 opacity-70" />}
                          </button>
                        ) : null}
                        {caption && <p className={cn(bubble, (photo || m.attachment) && 'mt-1')}>{caption}</p>}
                      </>
                    );
                  })()}
                  <span className="mt-0.5 flex shrink-0 items-center gap-1 whitespace-nowrap text-[10px] text-muted-foreground">
                    {day.format('h:mm A')}
                    {mine && (m.failed ? (
                      <button type="button" onClick={() => retry(m)} className="flex items-center gap-0.5 text-red-600 hover:underline"><AlertCircle className="size-3" /> Not sent · Retry</button>
                    ) : m.pending ? <Clock className="size-3" aria-label="Sending" /> : m.status === 'seen' ? <CheckCheck className="size-3 text-primary" aria-label="Seen" /> : <Check className="size-3" aria-label="Sent" />)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex-shrink-0 border-t bg-white">
        {initial.closed ? <p className="p-3 text-center text-[11px] text-muted-foreground">This conversation is closed.</p>
          : <MessageInput onSend={handleSend} text={text} setText={setText} onError={(msg) => setAlert(msg, 'error')} onTyping={() => sendTyping(chatId, { id: me._id, name: me.name })} />}
      </div>

      {viewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" onClick={() => setViewer(null)} role="dialog" aria-modal>
          <button type="button" aria-label="Close" onClick={() => setViewer(null)} className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"><X className="size-5" /></button>
          <a href={viewer} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="absolute right-16 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Open original"><Download className="size-5" /></a>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={viewer} alt="Shared photo" className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
