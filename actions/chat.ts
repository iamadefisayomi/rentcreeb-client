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

export async function sendMessage({ chatId, content, messageType = 'text' }: { chatId?: string; content: string; messageType?: 'text' | 'image' }) {
  const user = await me();
  if (!chatId) throw new Error('Missing chatId.');
  const c = (await conversation(chatId)) ?? (await openForProperty(chatId));
  const body = messageType === 'image' && /^https?:\/\//.test(content) ? { attachmentUrl: content } : { body: content };
  const { message } = await api(`/conversations/${c.id}/messages`, { body, auth: 'required' });
  const ppl = people(c, user);
  const receiverId = Object.keys(ppl).find((id) => id !== user.id)!;
  return { message: toWebMessage(message, c.id, ppl, user.id), chatId: c.id as string, receiverId };
}

export async function createChat(propertyId: string, _senderId: string) {
  const c = await openForProperty(propertyId);
  return { _id: c.id, propertyId, participants: [] };
}

/** All messages in a chat, oldest first. */
export async function getMessages(chatId: string): Promise<any[]> {
  const user = await me();
  const c = await conversation(chatId);
  if (!c) throw new Error('Invalid chat ID');
  const ppl = people(c, user);
  const out: any[] = [];
  let before: string | undefined;
  for (let i = 0; i < 5; i++) { // up to 500 messages
    const { messages } = await api(`/conversations/${c.id}/messages`, { query: { limit: 100, before }, auth: 'required' });
    out.push(...messages);
    if (messages.length < 100) break;
    before = messages[messages.length - 1].created_at;
  }
  return out.reverse().map((m) => toWebMessage(m, c.id, ppl, user.id));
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
