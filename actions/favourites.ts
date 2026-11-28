'use server';

import { revalidatePath } from 'next/cache';
import Routes from '@/Routes';
import { api, getMyProfile } from '@/lib/backend';
import { toWebProperty } from '@/lib/adapters';

/** Favourites are the app's "Saved" properties (same list on the website and in the app). */
export async function addToFavourites(propertyId: string) {
  try {
    if (!propertyId || typeof propertyId !== 'string') throw new Error('Invalid property ID');
    const [{ property }, profile, { properties }] = await Promise.all([
      api(`/properties/${encodeURIComponent(propertyId)}`, { auth: 'required' }),
      getMyProfile(),
      api('/properties/saved', { auth: 'required' }),
    ]);
    if (property.owner_id === profile.id) throw new Error('You cannot favourite your property!');
    const saved = (properties ?? []).some((p: any) => (p.id ?? p.property?.id) === property.id);
    await api(`/properties/${property.id}/save`, { method: saved ? 'DELETE' : 'POST', auth: 'required' });
    revalidatePath(Routes.dashboard.engagement.favourites);
    return { success: true, data: !saved };
  } catch (err: any) {
    return { success: false, data: null, message: err?.message || 'Something went wrong' };
  }
}

export async function getUserFavourites() {
  try {
    const { properties } = await api('/properties/saved', { auth: 'required' });
    return {
      success: true,
      data: (properties ?? []).map((p: any) => toWebProperty(p.property ?? p)).filter((p: any) => p && !p.isDeleted),
    };
  } catch (err: any) {
    return { success: false, data: [], message: err.message || 'Something went wrong' };
  }
}
