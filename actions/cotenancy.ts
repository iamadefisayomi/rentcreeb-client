"use server";

import { ApiError, publicApi } from "@/lib/backend";

/**
 * Co-Tenancy on the website (migration 058): public discovery and listing pages. Applying, agreements and payments
 * happen in the app, where identity verification lives. Same backend as the app (/cotenancy). Amounts are kobo.
 */
type R<T> = { success: true; data: T } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({
  success: false, message: e instanceof Error ? e.message : "Something went wrong", code: e instanceof ApiError ? (e.status === 404 ? "NOT_FOUND" : e.code) : undefined,
});
const FILTERS = ["q", "state", "lga", "model", "maxContributionKobo", "propertyType", "bathroom", "furnished", "gender", "replacement", "sort", "page"] as const;

export async function searchCoTenancy(params: Record<string, string | undefined>): Promise<R<{ listings: any[]; total: number; page: number; notReady?: boolean }>> {
  try {
    const query = Object.fromEntries(FILTERS.map((k) => [k, params[k]]).filter(([, v]) => v)) as Record<string, string>;
    return { success: true, data: await publicApi("/cotenancy/listings", { query, auth: "optional" }) };
  } catch (e) { return fail(e); }
}
export async function getCoListing(id: string): Promise<R<{ listing: any }>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { success: false, message: "Listing not found", code: "NOT_FOUND" };
  try { return { success: true, data: await publicApi(`/cotenancy/listings/${id}`, { auth: "optional" }) }; } catch (e) { return fail(e); }
}
