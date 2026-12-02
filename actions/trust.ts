"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/backend";

/** Trust levels and the Trust Centre (migration 048, master plan §13). Same data as the app. */
export type TrustLevel = { key: string; label: string; achieved: boolean; detail: string; date: string | null; limits: string };
export type ListingTrust = { listing: TrustLevel[]; owner: TrustLevel[]; ownerTransactions: number; openReports: number; lastUpdated: string; listedSince: string; disclaimer: string };

export async function getListingTrust(id: string): Promise<ListingTrust | null> {
  try { return await api<ListingTrust>(`/trust/listings/${encodeURIComponent(id)}`, { revalidate: 120 }); } catch { return null; }
}
export async function getUserTrust(id: string): Promise<{ levels: TrustLevel[]; transactions: number; openReports: number } | null> {
  try { return await api(`/trust/users/${encodeURIComponent(id)}`, { revalidate: 120 }); } catch { return null; }
}
export async function requestBusinessVerification(): Promise<{ success: boolean; message: string }> {
  try { const r = await api<{ message: string }>("/trust/business", { body: {}, auth: "required" }); revalidatePath("/dashboard/tools/details"); return { success: true, message: r.message }; }
  catch (e) { return { success: false, message: e instanceof Error ? e.message : "Could not send for review" }; }
}
