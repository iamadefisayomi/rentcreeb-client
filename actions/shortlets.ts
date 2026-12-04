"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";

/**
 * RentCreeb Shortlet on the website: search, stays, booking, payment, cancellation, check-in, reviews (guest) and
 * settings, calendar, requests and payouts (host). Same backend as the app (/shortlets). Amounts are kobo.
 */
export type ShortletCard = {
  id: string; slug: string | null; title: string; area: string | null; city: string | null; state: string | null; lat: number | null; lng: number | null;
  propertyType: string; bedrooms: number; bathrooms: number; isVerified: boolean; cover: string | null; nightlyKobo: number; maxGuests: number; beds: number;
  minNights: number; instant: boolean; amenities: string[]; rating: { average: number; count: number } | null;
};
export type ShortletSettings = {
  nightly_kobo: number; weekend_kobo: number | null; weekly_discount_pct: number; monthly_discount_pct: number; cleaning_fee_kobo: number; deposit_kobo: number;
  extra_guest_fee_kobo: number; guests_included: number; max_guests: number; beds: number; min_nights: number; max_nights: number; check_in_time: string; check_out_time: string;
  checkin_method: string; house_rules: string | null; amenities: string[]; cancellation_policy: string; booking_mode: "instant" | "request"; request_expiry_hours: number;
  checkin_instructions?: string | null; wifi_details?: string | null; caretaker_phone?: string | null;
};
export type Quote = {
  checkIn: string; checkOut: string; nights: number; guests: number; nightly: { date: string; priceKobo: number }[];
  accommodationBeforeDiscountKobo: number; discountPct: number; discountKobo: number; accommodationKobo: number; extraGuestKobo: number;
  cleaningKobo: number; serviceFeeKobo: number; depositKobo: number; totalKobo: number; policy: { key: string; name: string; summary: string; note: string };
};
export type StayBooking = {
  id: string; code: string; propertyId: string; title: string | null; slug: string | null; area: string; cover: string | null; checkIn: string; checkOut: string;
  nights: number; guests: number; status: string; paymentStatus: string; checkinStatus: string; refundStatus: string; payoutStatus: string; depositStatus: string;
  pricing: Quote & { commissionKobo?: number; hostPayoutKobo?: number }; policy: Quote["policy"] & { checkInTime: string; checkOutTime: string }; totalKobo: number; refundKobo: number;
  hostPayoutKobo: number; holdExpiresAt: string | null; requestExpiresAt: string | null; conversationId: string | null; note: string | null;
  cancelledBy: string | null; cancelReason: string | null; createdAt: string; guestName?: string; guestAvatar?: string | null;
};

type R<T> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({
  success: false, message: e instanceof Error ? e.message : "Something went wrong", code: e instanceof ApiError ? e.code : undefined,
});
const STAYS = "/dashboard/engagement/stays";
const HOST = "/dashboard/tools/shortlets";

// ── Guest ──
export async function searchShortlets(params: Record<string, string | number | undefined>): Promise<R<{ shortlets: ShortletCard[]; total: number; hasMore: boolean }>> {
  try { return { success: true, data: await api("/shortlets", { query: params, revalidate: 30 }) }; } catch (e) { return fail(e); }
}
export async function getShortlet(id: string): Promise<R<any>> {
  try { return { success: true, data: await publicApi(`/shortlets/${encodeURIComponent(id)}`) }; }
  catch (e) { return isNotFound(e) ? { success: false, message: "Stay not found", code: "NOT_FOUND" } : fail(e); }
}
export async function getShortletAvailability(id: string, from?: string, to?: string): Promise<R<{ days: { date: string; priceKobo: number; status: string }[]; minNights: number; maxNights: number }>> {
  try { return { success: true, data: await api(`/shortlets/${encodeURIComponent(id)}/availability`, { query: { from, to } }) }; } catch (e) { return fail(e); }
}
export async function quoteStay(b: { propertyId: string; checkIn: string; checkOut: string; guests: number }): Promise<R<{ quote: Quote; available: boolean; unavailableNights: string[]; bookingMode: string }>> {
  try { return { success: true, data: await api("/shortlets/quote", { body: b }) }; } catch (e) { return fail(e); }
}
/** Instant booking: returns the Paystack page to pay on. Request-to-book: the host is asked. */
export async function bookStay(b: { propertyId: string; checkIn: string; checkOut: string; guests: number; note?: string }): Promise<R<{ booking: StayBooking; payUrl: string | null }>> {
  try {
    const r = await api<{ booking: StayBooking; payment: { authorizationUrl: string } | null }>("/shortlets/bookings", {
      // Back to My stays after paying (the new booking is at the top; its status updates when Paystack confirms).
      body: { ...b, callbackUrl: `${NEXT_PUBLIC_BASE_URL}${STAYS}?paid=1` }, auth: "required",
    });
    revalidatePath(STAYS);
    return { success: true, data: { booking: r.booking, payUrl: r.payment?.authorizationUrl ?? null } };
  } catch (e) { return fail(e); }
}
export async function payStay(id: string): Promise<R<{ payUrl: string }>> {
  try {
    const r = await api<{ payment: { authorizationUrl: string } }>(`/shortlets/bookings/${id}/pay`, { body: { callbackUrl: `${NEXT_PUBLIC_BASE_URL}${STAYS}/${id}?paid=1` }, auth: "required" });
    return { success: true, data: { payUrl: r.payment.authorizationUrl } };
  } catch (e) { return fail(e); }
}
export async function myStays(): Promise<R<StayBooking[]>> {
  try { return { success: true, data: (await api<{ bookings: StayBooking[] }>("/shortlets/bookings", { auth: "required" })).bookings }; } catch (e) { return fail(e); }
}
export async function getStay(id: string): Promise<R<any>> {
  try { return { success: true, data: await api(`/shortlets/bookings/${encodeURIComponent(id)}`, { auth: "required" }) }; } catch (e) { return fail(e); }
}
async function stayAction(id: string, path: string, body: unknown, ok: string): Promise<R<any>> {
  try { const d = await api(`/shortlets/bookings/${encodeURIComponent(id)}/${path}`, { body: body ?? {}, auth: "required" }); revalidatePath(STAYS); revalidatePath(HOST); return { success: true, data: d, message: (d as any)?.message ?? ok }; }
  catch (e) { return fail(e); }
}
export const cancelStay = async (id: string, reason?: string) => stayAction(id, "cancel", { reason }, "Booking cancelled");
export const checkInStay = async (id: string) => stayAction(id, "check-in", {}, "Checked in. Enjoy your stay!");
export const checkOutStay = async (id: string) => stayAction(id, "check-out", {}, "Checked out. Thanks for staying!");
export const reportStayProblem = async (id: string, issue: string, message: string) => stayAction(id, "report", { issue, message }, "Report sent");
export const reviewStay = async (id: string, b: Record<string, unknown>) => stayAction(id, "review", b, "Thanks for your review");

// ── Host ──
export async function hostShortlets(): Promise<R<{ listings: any[]; payoutAccount: boolean }>> {
  try { return { success: true, data: await api("/shortlets/host/listings", { auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function hostSummary(): Promise<R<any>> {
  try { return { success: true, data: await api("/shortlets/host/summary", { auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function hostBookings(status?: string): Promise<R<StayBooking[]>> {
  try { return { success: true, data: (await api<{ bookings: StayBooking[] }>("/shortlets/host/bookings", { query: { status }, auth: "required" })).bookings }; } catch (e) { return fail(e); }
}
export async function saveShortletSettings(propertyId: string, b: Record<string, unknown>): Promise<R<any>> {
  try { const d = await api(`/shortlets/host/listings/${propertyId}/settings`, { method: "PUT", body: b, auth: "required" }); revalidatePath(HOST); return { success: true, data: d }; } catch (e) { return fail(e); }
}
export async function getHostCalendar(propertyId: string, from?: string, to?: string): Promise<R<{ days: any[]; minNights: number }>> {
  try { return { success: true, data: await api(`/shortlets/host/listings/${propertyId}/calendar`, { query: { from, to }, auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function saveHostCalendar(propertyId: string, days: { date: string; available: boolean; priceKobo?: number | null }[]): Promise<R<null>> {
  try { await api(`/shortlets/host/listings/${propertyId}/calendar`, { method: "PUT", body: { days }, auth: "required" }); return { success: true, data: null, message: "Calendar updated" }; } catch (e) { return fail(e); }
}
async function hostAction(id: string, path: string, body: unknown, ok: string): Promise<R<any>> {
  try { const d = await api(`/shortlets/host/bookings/${encodeURIComponent(id)}/${path}`, { body: body ?? {}, auth: "required" }); revalidatePath(HOST); return { success: true, data: d, message: ok }; }
  catch (e) { return fail(e); }
}
export const acceptStay = async (id: string) => hostAction(id, "accept", {}, "Request accepted. The guest has 12 hours to pay.");
export const declineStay = async (id: string, reason?: string) => hostAction(id, "decline", { reason }, "Request declined");
export const claimDeposit = async (id: string, amountKobo: number, reason: string) => hostAction(id, "deposit-claim", { amountKobo, reason }, "Claim sent to RentCreeb for review");
