"use server";

import { api } from "@/lib/backend";

/** Referral credits and partner services on the website (migration 050). */
export type Partner = { id: string; category: string; name: string; description: string | null; offer: string | null; logo_url: string | null; website: string | null; cities: string[] };
export async function getReferrals(): Promise<any | null> {
  try { return await api("/referrals/mine", { auth: "required" }); } catch { return null; }
}
export async function claimReferral(code: string): Promise<{ success: boolean; message: string }> {
  try { const r = await api<{ message: string }>("/referrals/claim", { body: { code }, auth: "required" }); return { success: true, message: r.message }; }
  catch (e: any) { return { success: false, message: e?.message ?? "Could not add the code" }; }
}
export async function getPartners(category?: string): Promise<Partner[]> {
  try { return (await api<{ partners: Partner[] }>("/partners", { query: { category }, revalidate: 300 })).partners; } catch { return []; }
}
export async function enquirePartner(id: string, note?: string): Promise<{ success: boolean; message: string }> {
  try { const r = await api<{ message: string }>(`/partners/${id}/enquire`, { body: { note }, auth: "required" }); return { success: true, message: r.message }; }
  catch (e: any) { return { success: false, message: e?.status === 401 ? "Sign in to ask for a quote" : e?.message ?? "Could not send" }; }
}
