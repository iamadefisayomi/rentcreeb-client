"use server";

import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";

/** Client view of a quote / invoice sent from RentCreeb (migration 057). Public: anyone with the private link. */
export async function getSharedDoc(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  try { return (await publicApi<{ document: any }>(`/docs/public/${token}`, { auth: "none" })).document; }
  catch (e) { if (isNotFound(e)) return null; throw e; }
}
export async function respondToQuote(token: string, decision: "accept" | "decline", name: string) {
  try {
    const r = await api<{ ok: true; status: string }>(`/docs/public/${token}/respond`, { method: "POST", body: { decision, name }, auth: "none" });
    return { success: true as const, status: r.status };
  } catch (e) { return { success: false as const, message: e instanceof ApiError ? e.message : "Something went wrong" }; }
}
