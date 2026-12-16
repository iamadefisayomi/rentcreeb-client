'use server';

import { api, ApiError } from '@/lib/backend';
import { toWebChat, toWebMessage } from '@/lib/adapters';
import { getCurrentUser } from './auth';

/**
 * Website chats are the backend's conversations, shared with the app's Messages tab. A chat started from a listing
 * ("Message agent") is an enquiry conversation with the listing's owner; phone numbers are removed from it.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function me() {
  const { data: user } = await getCurrentUser();
  if (!user) throw new Error('Login to continue');
  return user;
}

async function conversation(id: string) {
  if (!UUID.test(id)) return null;
  try {
    return (await api(`/conversations/${id}`, { auth: 'required' })).conversation;
  } catch (e) {
    if (e instanceof ApiError && [403, 404, 422].includes(e.status)) return null;
    throw e;
  }
}

/** Open (or reuse) the enquiry chat about a listing; accepts a property id, slug or old website id. */
async function openForProperty(propertyId: string) {
  const { property } = await api(`/properties/${encodeURIComponent(propertyId)}`);
  const { conversation: c } = await api('/conversations/open', { body: { contextType: 'property', contextId: property.id }, auth: 'required' });
  return c;
}

function people(c: any, user: any) {
  const other = c.other ? { _id: c.other.id, name: [c.other.first_name, c.other.last_name].filter(Boolean).join(' ') || 'RentCreeb', image: c.other.avatar_url ?? null } : { _id: 'support', name: 'RentCreeb Support', image: null };
  return { [user.id]: { _id: user.id, name: user.name, image: user.image }, [other._id]: other } as Record<string, any>;
}

const PAGE_SIZE = 40;
const nameOf = (p: any) => [p?.first_name, p?.last_name].filter(Boolean).join(' ') || 'RentCreeb';

/**
 * One round trip for the chat screen: the conversation (partner + listing context) and the newest messages, in
 * parallel. Older messages load on demand (getOlderMessages). Returns null when the chat doesn't exist / isn't yours.
 */
export async function getConversationPage(chatId: string) {
  if (!UUID.test(chatId)) return null;
  const [user, c, page] = await Promise.all([
    me(),
    conversation(chatId),
    api(`/conversations/${chatId}/messages`, { query: { limit: PAGE_SIZE }, auth: 'required' }).catch(() => null),
  ]);
  if (!c || !page) return null;
  const ppl = people(c, user);
  const partnerId = Object.keys(ppl).find((id) => id !== user.id)!;
  const ctx = c.context ?? null;
  return {
    messages: ((page.messages ?? []) as any[]).reverse().map((m) => toWebMessage(m, c.id, ppl, user.id)),
    hasMore: (page.messages ?? []).length === PAGE_SIZE,
    partner: { _id: partnerId, ...ppl[partnerId], verified: !!c.other?.nin_verified },
    context: ctx ? { title: ctx.title ?? null, href: ctx.kind === 'shortlet' && ctx.propertyId ? `/stays/${ctx.propertyId}` : ctx.slug || ctx.propertyId ? `/property/${ctx.slug ?? ctx.propertyId}` : null, kind: ctx.kind ?? c.contextType } : null,
    closed: !!c.closed,
    me: { _id: user.id, name: user.name, image: user.image ?? null },
  };
}

/** The page of messages before `before` (ISO time of the oldest one shown), oldest first. */
export async function getOlderMessages(chatId: string, before: string, partner: { _id: string; name: string; image: string | null }, meUser: { _id: string; name: string; image: string | null }) {
  if (!UUID.test(chatId)) return { messages: [], hasMore: false };
  const { messages = [] } = await api(`/conversations/${chatId}/messages`, { query: { limit: PAGE_SIZE, before }, auth: 'required' });
  const ppl = { [meUser._id]: meUser, [partner._id]: partner };
  return { messages: (messages as any[]).reverse().map((m) => toWebMessage(m, chatId, ppl, meUser._id)), hasMore: messages.length === PAGE_SIZE };
}

/**
 * Send a message. In an existing chat this is a single backend call; the chat window already knows who is who,
 * so only the sender id is filled in here. `chatId` may also be a listing id ("Message agent" starts the chat).
 */
export async function sendMessage({ chatId, content, messageType = 'text' }: { chatId?: string; content: string; messageType?: 'text' | 'image' }) {
  if (!chatId) throw new Error('Missing chatId.');
  const text = String(content ?? '').trim();
  if (!text) throw new Error('Type a message first.');
  const body = messageType === 'image' && /^https?:\/\//.test(text) ? { attachmentUrl: text } : { body: text };
  const post = (id: string) => api(`/conversations/${id}/messages`, { body, auth: 'required' });
  let id = chatId;
  let out: any;
  try {
    if (!UUID.test(chatId)) throw new ApiError(404, 'not a conversation');
    out = await post(chatId); // the usual case: one backend call
  } catch (e) {
    // Not an existing conversation: `chatId` is a listing, so open (or reuse) the enquiry chat about it.
    if (!(e instanceof ApiError && [403, 404, 422].includes(e.status))) throw e;
    id = (await openForProperty(chatId)).id;
    out = await post(id);
  }
  const message = out.message;
  const self = { _id: message.sender_id, name: '', image: null };
  return { message: toWebMessage(message, id, { [message.sender_id]: self }, message.sender_id), chatId: id, receiverId: null as string | null };
}

const MAX_FILE = 25 * 1024 * 1024;
const FILE_TYPES = /^(image\/(jpeg|png|webp|heic|heif)|video\/(mp4|quicktime)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet)|application\/vnd\.ms-excel|text\/plain)$/;

/**
 * Send a photo or file (FormData: file, caption?). Same as the app: the file goes to private storage
 * (chat-files) and the message carries it; only the two people in the chat get a (short-lived) link.
 */
export async function sendAttachment(chatId: string, form: FormData) {
  if (!UUID.test(chatId)) throw new Error('Open the conversation first.');
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) throw new Error('Choose a file to send.');
  if (file.size > MAX_FILE) throw new Error('Files must be 25MB or smaller.');
  if (file.type && !FILE_TYPES.test(file.type)) throw new Error('Send a photo, video, PDF, Word, Excel or text file.');
  const caption = String(form.get('caption') ?? '').trim().slice(0, 4000);
  const up = new FormData();
  up.append('files', file, file.name || 'file');
  const { files } = await api<{ files: { path: string; mime: string; size: number }[] }>('/uploads?folder=chat-files', { method: 'POST', body: up, auth: 'required' });
  const f = files?.[0];
  if (!f?.path) throw new Error('The upload did not complete. Please try again.');
  const { message } = await api(`/conversations/${chatId}/messages`, {
    body: { ...(caption ? { body: caption } : {}), attachment: { path: f.path, name: (file.name || 'file').slice(0, 200), type: f.mime, size: f.size } }, auth: 'required',
  });
  const self = { _id: message.sender_id, name: '', image: null };
  return { message: toWebMessage(message, chatId, { [message.sender_id]: self }, message.sender_id) };
}

/** A fresh link for an attachment (signed links expire after an hour). */
export async function getAttachmentUrl(chatId: string, messageId: string) {
  if (!UUID.test(chatId) || !UUID.test(messageId)) return null;
  const { message } = await api(`/conversations/${chatId}/messages/${messageId}`, { auth: 'required' });
  return (message?.attachment_url as string | null) ?? null;
}

export async function createChat(propertyId: string, _senderId: string) {
  const c = await openForProperty(propertyId);
  return { _id: c.id, propertyId, participants: [] };
}

export async function markAsSeen(chatId: string, _userId: string) {
  if (UUID.test(chatId)) await api(`/conversations/${chatId}/read`, { method: 'POST', auth: 'required' }).catch(() => undefined);
  return { success: true };
}

export async function getUserChats(_userId: string) {
  const user = await me();
  const { conversations } = await api('/conversations', { auth: 'required' });
  return (conversations ?? []).map((c: any) => toWebChat(c, user));
}

export async function getUnreadMessagesGrouped() {
  try {
    const { data: user } = await getCurrentUser();
    if (!user?.id) return [];
    const { conversations } = await api('/conversations', { auth: 'required' });
    return (conversations ?? [])
      .filter((c: any) => c.unreadCount > 0)
      .map((c: any) => ({
        _id: { chatId: c.id, sender: c.other?.id ?? 'support' },
        chatId: c.id,
        count: c.unreadCount,
        senderName: c.other ? [c.other.first_name, c.other.last_name].filter(Boolean).join(' ') || 'RentCreeb' : 'RentCreeb Support',
        senderId: c.other?.id ?? 'support',
      }));
  } catch {
    return [];
  }
}

/**
 * "Message" on an agent's public profile: open (or reuse) a direct chat with the agent and send the first message.
 * All contact stays on RentCreeb (profiles show no phone or email; phone numbers are removed from these chats).
 */
export async function messageAgent(agentId: string, content: string): Promise<{ success: true; chatId: string } | { success: false; message: string; signIn?: boolean }> {
  try {
    if (!UUID.test(agentId)) return { success: false, message: 'Agent not found' };
    const text = String(content ?? '').trim();
    if (text.length < 2) return { success: false, message: 'Type a message first.' };
    const { data: user } = await getCurrentUser();
    if (!user) return { success: false, signIn: true, message: 'Sign in to message this agent.' };
    const { conversation: c } = await api('/conversations/open', { body: { contextType: 'agent', contextId: agentId }, auth: 'required' });
    await api(`/conversations/${c.id}/messages`, { body: { body: text.slice(0, 4000) }, auth: 'required' });
    return { success: true, chatId: c.id };
  } catch (e) {
    return { success: false, message: e instanceof Error ? e.message : 'Could not send your message' };
  }
}
