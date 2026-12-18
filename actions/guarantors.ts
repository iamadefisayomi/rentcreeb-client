"use server";

import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";

/** A guarantor undertaking sent from RentCreeb (migration 065). Public: anyone with the private link. */
export async function getUndertaking(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  try { return (await publicApi<{ undertaking: any }>(`/agreements/guarantor/public/${token}`, { auth: "none" })).undertaking; }
  catch (e) { if (isNotFound(e)) return null; throw e; }
}
export async function signUndertaking(token: string, name: string) {
  try {
    await api<{ ok: true }>(`/agreements/guarantor/public/${token}/sign`, { method: "POST", body: { name, agree: true }, auth: "none" });
    return { success: true as const };
  } catch (e) { return { success: false as const, message: e instanceof ApiError ? e.message : "Something went wrong" }; }
}
export async function declineUndertaking(token: string, reason: string) {
  try {
    await api<{ ok: true }>(`/agreements/guarantor/public/${token}/decline`, { method: "POST", body: { reason: reason || undefined }, auth: "none" });
    return { success: true as const };
  } catch (e) { return { success: false as const, message: e instanceof ApiError ? e.message : "Something went wrong" }; }
}
