"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";

/**
 * Offers, deals and agent commissions on the website (migration 052). Customers and owners answer offers, agree and pay
 * commissions (held by RentCreeb, split to agents on completion), confirm completion and review their agent.
 */
type R<T> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({
  success: false, code: e instanceof ApiError ? e.code : undefined,
  message: e instanceof ApiError && e.code === "VERIFICATION_REQUIRED" ? "Verify your identity (NIN) first. Go to Account → Verification." : e instanceof Error ? e.message : "Something went wrong",
});
const BASE = "/dashboard/engagement/deals";

export async function getOffersAndDeals(): Promise<R<{ offers: any[]; deals: any[] }>> {
  try {
    const [o, d] = await Promise.all([api<{ offers: any[] }>("/agent/offers", { auth: "required" }), api<{ deals: any[] }>("/agent/deals", { auth: "required" })]);
    return { success: true, data: { offers: o.offers ?? [], deals: d.deals ?? [] } };
  } catch (e) {
    // Before migration 052 the endpoints don't exist yet: show an empty page rather than an error.
    if (e instanceof ApiError && (e.status === 404 || e.status === 503)) return { success: true, data: { offers: [], deals: [] } };
    return fail(e);
  }
}
export async function getOffer(id: string): Promise<R<any>> { try { return { success: true, data: await api<any>(`/agent/offers/${id}`, { auth: "required" }) }; } catch (e) { return fail(e); } }
export async function getDeal(id: string): Promise<R<any>> { try { return { success: true, data: await api<any>(`/agent/deals/${id}`, { auth: "required" }) }; } catch (e) { return fail(e); } }

const act = async (path: string, body: unknown, revalidate: string, message: string): Promise<R<{ payUrl: string | null; dealId?: string }>> => {
  try {
    const r = await api<{ payment?: { authorizationUrl: string }; transactionId?: string; note?: string }>(path, { body: body ?? {}, auth: "required" });
    revalidatePath(revalidate); revalidatePath(BASE);
    return { success: true, data: { payUrl: r?.payment?.authorizationUrl ?? null, dealId: r?.transactionId }, message: r?.note ?? message };
  } catch (e) { return fail(e); }
};

export async function answerOffer(id: string, action: "accept" | "reject" | "counter", amountKobo?: number, note?: string) {
  return act(`/agent/offers/${id}/${action}`, { amountKobo, note }, `${BASE}/offer/${id}`, action === "accept" ? "Offer accepted. The deal is open." : action === "reject" ? "Offer declined" : "Counter-offer sent");
}
export async function agreeCommission(dealId: string, agreementId: string) { return act(`/agent/commissions/${agreementId}/agree`, {}, `${BASE}/${dealId}`, "Commission agreed"); }
export async function payCommission(dealId: string, agreementId: string) {
  return act(`/agent/commissions/${agreementId}/pay`, { callbackUrl: `${NEXT_PUBLIC_BASE_URL}${BASE}/${dealId}?paid=1` }, `${BASE}/${dealId}`, "");
}
export async function disputeCommission(dealId: string, agreementId: string, reason: string) { return act(`/agent/commissions/${agreementId}/dispute`, { reason }, `${BASE}/${dealId}`, "Dispute opened. RentCreeb will review it."); }
export async function confirmDeal(dealId: string) { return act(`/agent/deals/${dealId}/confirm`, {}, `${BASE}/${dealId}`, "Thanks, confirmed"); }
export async function reviewAgent(dealId: string, b: Record<string, unknown>) { return act(`/agent/deals/${dealId}/review`, b, `${BASE}/${dealId}`, "Thanks for your review"); }
export async function documentUrl(dealId: string, docId: string): Promise<R<{ url: string }>> {
  try { return { success: true, data: await api<{ url: string }>(`/agent/deals/${dealId}/documents/${docId}/url`, { auth: "required" }) }; } catch (e) { return fail(e); }
}
