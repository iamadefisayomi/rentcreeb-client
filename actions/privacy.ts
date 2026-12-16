"use server";

import { cookies } from "next/headers";
import { api, ApiError, clearSessionCookies } from "@/lib/backend";

/** Dashboard → Privacy & data: the same consent settings and data rights as the app (NDPA 2023 s.26, s.34–38). */
export type PrivacyPrefs = { analytics: boolean; personalisation: boolean; marketing: boolean; decided?: boolean; decidedAt?: string | null };

const fail = (e: unknown) => ({ success: false as const, message: e instanceof Error ? e.message : "Something went wrong", code: e instanceof ApiError ? e.code : undefined });

export async function getPrivacyPrefs() {
  try { return { success: true as const, data: (await api<{ prefs: PrivacyPrefs }>("/support/privacy-prefs", { auth: "required" })).prefs }; } catch (e) { return fail(e); }
}

export async function setPrivacyPrefs(prefs: Pick<PrivacyPrefs, "analytics" | "personalisation" | "marketing">) {
  try { return { success: true as const, data: (await api<{ prefs: PrivacyPrefs }>("/support/privacy-prefs", { method: "PUT", body: { prefs }, auth: "required" })).prefs }; } catch (e) { return fail(e); }
}

/** Emails the export to the account address (the download goes through /api/my-data). */
export async function emailMyData() {
  try { await api("/users/me/export", { method: "POST", body: {}, auth: "required" }); return { success: true as const, message: "Sent. Check your email." }; } catch (e) { return fail(e); }
}

/** Closes the account (anonymised; see the Privacy Policy) and signs this browser out. */
export async function deleteMyAccount(confirm: string) {
  if (confirm !== "DELETE") return { success: false as const, message: "Type DELETE to confirm" };
  try {
    await api("/users/me", { method: "DELETE", body: { confirm: "DELETE" }, auth: "required" });
    await clearSessionCookies();
    (await cookies()).delete("rc_user");
    return { success: true as const, message: "Your account has been deleted" };
  } catch (e) { return fail(e); }
}
