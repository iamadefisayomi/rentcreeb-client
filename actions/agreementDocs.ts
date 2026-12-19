"use server";

import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";

/** An agreement sent from RentCreeb to someone without an account (migration 065). Public: anyone with the private link. */
export async function getSignable(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  try { return (await publicApi<{ agreement: any }>(`/agreements/docs/public/${token}`, { auth: "none" })).agreement; }
  catch (e) { if (isNotFound(e)) return null; throw e; }
}
export async function signAgreement(token: string, name: string) {
  try {
    await api<{ ok: true }>(`/agreements/docs/public/${token}/sign`, { method: "POST", body: { name, agree: true }, auth: "none" });
    return { success: true as const };
  } catch (e) { return { success: false as const, message: e instanceof ApiError ? e.message : "Something went wrong" }; }
}
export async function declineAgreement(token: string, reason: string) {
  try {
    await api<{ ok: true }>(`/agreements/docs/public/${token}/decline`, { method: "POST", body: { reason: reason || undefined }, auth: "none" });
    return { success: true as const };
  } catch (e) { return { success: false as const, message: e instanceof ApiError ? e.message : "Something went wrong" }; }
}
