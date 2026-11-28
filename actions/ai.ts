"use server"

import { errorMessage } from '@/constants';
import { api, ApiError } from '@/lib/backend';

/** "Generate description": written by the RentCreeb backend's AI (no AI key on the website any more). */
export async function generatePropertyDescription({
  description,
  property,
}: {
  description: string;
  property?: string;
}) {
  try {
    if (!description || description.length < 20) throw new Error('invalid request.');
    const { description: text } = await api('/web/ai/property-description', { body: { description, property }, auth: 'required' });
    return { success: true, message: '', data: text as string };
  } catch (err: any) {
    if (err instanceof ApiError && err.status === 403) return errorMessage('Only agent and landlord accounts can use this.');
    return errorMessage(err.message);
  }
}
