"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";

/**
 * Artisan marketplace on the website (migration 051): directory, public profiles, posting a job and managing it
 * (quotes, counter-offers, protected payment, extra work, new times, completion, disputes, reviews).
 */
export type Category = { code: string; name: string; high_risk: boolean; services?: Category[] };
export type ArtisanCard = {
  id: string; name: string; personName: string; avatarUrl: string | null; accountType: string; skill: string | null; areas: string[]; rating: number; reviews: number; yearsExperience: number;
  level: string; levelLabel: string; identityVerified: boolean; professionalVerified: boolean; available: boolean; emergency: boolean; responseMinutes: number | null; sponsored: boolean;
};
type R<T> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({
  success: false, code: e instanceof ApiError ? e.code : undefined,
  message: e instanceof ApiError && e.code === "VERIFICATION_REQUIRED" ? "Verify your identity (NIN) first. Go to Account → Verification." : e instanceof Error ? e.message : "Something went wrong",
});
const back = (jobId: string) => `${NEXT_PUBLIC_BASE_URL}/dashboard/engagement/jobs/${jobId}?paid=1`;

export async function getCategories(): Promise<Category[]> {
  try { return (await api<{ categories: Category[] }>("/artisan/categories", { revalidate: 600 })).categories; } catch { return []; }
}
export async function searchArtisans(q: Record<string, string | undefined>): Promise<{ artisans: ArtisanCard[]; total: number }> {
  try { return await api("/artisan/search", { query: { ...q, limit: "40" }, revalidate: 60 }); } catch { return { artisans: [], total: 0 }; }
}
export async function getArtisanPublic(idOrSlug: string): Promise<any | null> {
  // null = this artisan doesn't exist (404 page); other failures throw so the page offers a retry instead of a 404.
  try {
    if (!/^[0-9a-f-]{36}$/i.test(idOrSlug) && !/^[a-z0-9-]{2,80}$/i.test(idOrSlug)) return null;
    const id = /^[0-9a-f-]{36}$/i.test(idOrSlug) ? idOrSlug : (await publicApi<{ id: string }>(`/artisan/by-slug/${encodeURIComponent(idOrSlug)}`, { revalidate: 300 })).id;
    return await publicApi(`/artisan/${id}/public`, { revalidate: 120 });
  } catch (e) { if (isNotFound(e)) return null; throw e; }
}

// ── Customer jobs ──
export async function getMyJobs(): Promise<R<any[]>> {
  try { return { success: true, data: (await api<{ jobs: any[] }>("/jobs/mine", { auth: "required" })).jobs }; } catch (e) { return fail(e); }
}
export async function getJob(id: string): Promise<R<{ detail: any; quotes: any[]; variations: any[]; updates: any[]; reschedules: any[] }>> {
  try {
    const p = `/jobs/${encodeURIComponent(id)}`;
    const [detail, quotes, variations, updates, reschedules] = await Promise.all([
      api(p, { auth: "required" }), api<{ quotes: any[] }>(`${p}/quotes`, { auth: "required" }).catch(() => ({ quotes: [] })),
      api<{ variations: any[] }>(`${p}/variations`, { auth: "required" }).catch(() => ({ variations: [] })), api<{ updates: any[] }>(`${p}/updates`, { auth: "required" }).catch(() => ({ updates: [] })),
      api<{ reschedules: any[] }>(`${p}/reschedules`, { auth: "required" }).catch(() => ({ reschedules: [] })),
    ]);
    return { success: true, data: { detail, quotes: quotes.quotes, variations: variations.variations, updates: updates.updates, reschedules: reschedules.reschedules } };
  } catch (e) { return fail(e); }
}
export async function postJob(b: Record<string, unknown>): Promise<R<{ id: string; invited: boolean }>> {
  try { const r = await api<{ job: { id: string }; invited: boolean }>("/jobs/requests", { body: b, auth: "required" }); return { success: true, data: { id: r.job.id, invited: r.invited } }; } catch (e) { return fail(e); }
}
const act = async (path: string, body: unknown, jobId: string, message: string): Promise<R<{ payUrl: string | null }>> => {
  try {
    const r = await api<{ payment?: { authorizationUrl: string } }>(path, { body: body ?? {}, auth: "required" });
    revalidatePath(`/dashboard/engagement/jobs/${jobId}`);
    return { success: true, data: { payUrl: r?.payment?.authorizationUrl ?? null }, message };
  } catch (e) { return fail(e); }
};
export async function acceptQuote(jobId: string, quoteId: string) { return act(`/jobs/quotes/${quoteId}/accept`, { callbackUrl: back(jobId) }, jobId, ""); }
export async function counterQuote(jobId: string, quoteId: string, amountKobo: number, note?: string) { return act(`/jobs/quotes/${quoteId}/counter`, { amountKobo, note }, jobId, "Counter-offer sent"); }
export async function decideVariation(jobId: string, vid: string, decision: "approve" | "reject") { return act(`/jobs/${jobId}/variations/${vid}/${decision}`, { callbackUrl: back(jobId) }, jobId, decision === "reject" ? "Declined: the agreed scope stands" : ""); }
export async function decideReschedule(jobId: string, rid: string, decision: "accept" | "decline") { return act(`/jobs/${jobId}/reschedule/${rid}/${decision}`, {}, jobId, decision === "accept" ? "New time accepted" : "Kept the original time"); }
export async function confirmCompletion(jobId: string) { return act(`/jobs/${jobId}/confirm-completion`, {}, jobId, "Confirmed. The artisan has been paid."); }
export async function decideEstimate(jobId: string, decision: "approve" | "reject") { return act(`/jobs/${jobId}/report/${decision}`, {}, jobId, decision === "approve" ? "Estimate approved" : "Asked for a revised estimate"); }
export async function openToAll(jobId: string) { return act(`/jobs/${jobId}/open-to-all`, {}, jobId, "Opened to all matching artisans"); }
export async function cancelJob(jobId: string, reason?: string) { return act(`/jobs/${jobId}/cancel`, { reason }, jobId, "Job cancelled"); }
export async function openDispute(jobId: string, category: string, description: string) { return act(`/jobs/${jobId}/disputes`, { category, description }, jobId, "Dispute opened. The artisan has 72 hours to respond."); }
export async function reviewJob(jobId: string, b: Record<string, unknown>) { return act(`/jobs/${jobId}/review`, b, jobId, "Thanks for your review"); }
