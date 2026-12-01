"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { uploadImages } from "@/lib/uploads";
import Routes from "@/Routes";

/**
 * Add / edit / manage listings on the website with the same backend calls as the app's Add Listing and My Listings
 * (/properties). Listing data is sent in the backend's own shape (no website-only conversion).
 */
export type ListingInput = {
  title: string; description?: string; propertyType: string; listedIn: "for-rent" | "for-sale" | "short-let";
  bedrooms: number; bathrooms: number; parking: boolean; parkingSpaces: number; sizeSqm?: number; yearBuilt?: number;
  plotCount?: number; titleDocument?: string; commercialUse?: string;
  address: string; area: string; city: string; state: string; landmark?: string; lat?: number; lng?: number;
  priceKobo: number; pricePeriod: "year" | "month" | "outright" | "night"; inspectionFeeKobo?: number; cautionFeeKobo?: number; agencyFeeKobo?: number;
  amenities: string[]; securityFeatures: string[]; videoUrls: string[];
};
export type MediaRow = { id: string; url: string; media_type: "image" | "video"; position: number };
export type MyListing = {
  id: string; slug: string | null; title: string; status: string; property_type: string; price_kobo: number; price_period: string;
  bedrooms: number; bathrooms: number; area: string | null; city: string | null; address: string | null; rejection_reason?: string | null;
  property_media: MediaRow[]; viewsThisWeek: number; bookingsCount: number; created_at: string; updated_at?: string | null; listed_in?: string | null;
};
export type ListingReport = { state: string; title: string; summary: string; fixes: { text: string; required: boolean }[]; passed: string[]; rejectionReason: string | null; checkedAt: string | null };

const MINE = Routes.dashboard["professional tools"]["my properties"];
type Result<T = null> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };

function fail(e: unknown): { success: false; message: string; code?: string } {
  if (e instanceof ApiError) {
    if (e.code === "VERIFICATION_REQUIRED") return { success: false, code: e.code, message: "Verify your identity (NIN) before publishing a listing." };
    if (e.code === "SUBSCRIPTION_REQUIRED") return { success: false, code: e.code, message: "An active plan is required to publish listings." };
    if (e.code === "LISTING_LIMIT_REACHED") return { success: false, code: e.code, message: e.message };
    if (e.code === "PHONE_VERIFICATION_REQUIRED") return { success: false, code: e.code, message: "Confirm your email address or phone number before uploading photos." };
    return { success: false, code: e.code, message: e.message };
  }
  return { success: false, message: e instanceof Error ? e.message : "Something went wrong" };
}
const done = () => { revalidatePath(MINE); revalidatePath("/"); };

export async function getMyListings(): Promise<Result<MyListing[]>> {
  try { return { success: true, data: (await api<{ properties: MyListing[] }>("/properties/mine", { auth: "required" })).properties ?? [] }; }
  catch (e) { return fail(e); }
}

/** The full listing for the edit form (owner view, includes drafts and paused listings). */
export async function getListingForEdit(id: string): Promise<Result<any>> {
  try { return { success: true, data: (await api<{ property: any }>(`/properties/${encodeURIComponent(id)}/manage`, { auth: "required" })).property }; }
  catch (e) { return fail(e); }
}

/** Upload photos (FormData "files"); returns CDN URLs in order. Listing photos get the RentCreeb watermark. */
export async function uploadListingPhotos(form: FormData): Promise<Result<string[]>> {
  try {
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) throw new Error("No photos to upload");
    return { success: true, data: await uploadImages(files, "properties") };
  } catch (e) { return fail(e); }
}

/** New listing. `publish: false` saves a private draft (anything can be missing). */
export async function createListing(input: ListingInput, media: { url: string; type: "image" | "video" }[], publish: boolean, nearby: { category: string; name: string; distanceKm: number }[] = []): Promise<Result<{ id: string }>> {
  try {
    const { property, message } = await api<{ property: { id: string }; message: string }>("/properties", { body: { ...input, media, publish }, auth: "required" });
    if (nearby.length) await api(`/properties/${property.id}/nearby`, { body: { places: nearby }, auth: "required" }).catch(() => undefined);
    done();
    return { success: true, data: { id: property.id }, message };
  } catch (e) { return fail(e); }
}

/** Save changes; new photos are appended and then the whole order (first = cover) is saved. */
export async function updateListing(id: string, input: Partial<ListingInput>, newMedia: { url: string; type: "image" | "video" }[], order: (string | number)[]): Promise<Result<null>> {
  try {
    await api(`/properties/${id}`, { method: "PATCH", body: input, auth: "required" });
    let added: MediaRow[] = [];
    if (newMedia.length) added = (await api<{ media: MediaRow[] }>(`/properties/${id}/media`, { body: { media: newMedia }, auth: "required" })).media ?? [];
    // `order` holds saved media ids and indexes into newMedia (numbers) in display order.
    const ids = order.map((k) => (typeof k === "number" ? added[k]?.id : k)).filter(Boolean) as string[];
    if (ids.length) await api(`/properties/${id}/media/order`, { method: "PUT", body: { ids }, auth: "required" });
    done();
    return { success: true, data: null, message: "Changes saved" };
  } catch (e) { return fail(e); }
}

export async function removeListingMedia(id: string, mediaId: string): Promise<Result<null>> {
  try { await api(`/properties/${id}/media/${mediaId}`, { method: "DELETE", auth: "required" }); return { success: true, data: null }; }
  catch (e) { return fail(e); }
}

export async function submitListing(id: string): Promise<Result<null>> {
  try { const { message } = await api<{ message: string }>(`/properties/${id}/submit`, { method: "POST", auth: "required" }); done(); return { success: true, data: null, message }; }
  catch (e) { return fail(e); }
}
export async function pauseListing(id: string): Promise<Result<null>> {
  try { await api(`/properties/${id}/pause`, { method: "POST", auth: "required" }); done(); return { success: true, data: null, message: "Listing paused" }; }
  catch (e) { return fail(e); }
}
export async function resumeListing(id: string): Promise<Result<null>> {
  try { await api(`/properties/${id}/resume`, { method: "POST", auth: "required" }); done(); return { success: true, data: null, message: "Listing is live again" }; }
  catch (e) { return fail(e); }
}
export async function deleteListing(id: string): Promise<Result<null>> {
  try { await api(`/properties/${id}`, { method: "DELETE", auth: "required" }); done(); return { success: true, data: null, message: "Listing deleted" }; }
  catch (e) { return fail(e); }
}
export async function getListingReport(id: string): Promise<Result<ListingReport>> {
  try { return { success: true, data: (await api<{ report: ListingReport }>(`/properties/${id}/review`, { auth: "required" })).report }; }
  catch (e) { return fail(e); }
}
