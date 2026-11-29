"use server";

import { api, ApiError } from "@/lib/backend";

/** Two-factor authentication settings (same as the app's Password & Security): a sign-in code by SMS or email. */
export type TwoFactorMethod = "sms" | "email";
export type TwoFactorStatus = { enabled: boolean; method: TwoFactorMethod | null; enabledAt: string | null; methods: Record<TwoFactorMethod, { available: boolean; destination: string }> };

const fail = (e: unknown) => ({ success: false as const, message: e instanceof Error ? e.message : "Something went wrong", code: e instanceof ApiError ? e.code : undefined });

export async function getTwoFactorStatus() {
  try { return { success: true as const, data: await api<TwoFactorStatus>("/auth/2fa", { auth: "required" }) }; } catch (e) { return fail(e); }
}
/** Turn on, step 1 (sends a code to that method). */
export async function startTwoFactorSetup(method: TwoFactorMethod) {
  try { return { success: true as const, data: await api<{ destination: string }>("/auth/2fa/setup", { body: { method }, auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function enableTwoFactor(method: TwoFactorMethod, code: string) {
  try { await api("/auth/2fa/enable", { body: { method, code }, auth: "required" }); return { success: true as const, message: "Two-factor authentication is on" }; } catch (e) { return fail(e); }
}
/** Turn off, step 1 (sends a code to the method in use). */
export async function requestTwoFactorDisable() {
  try { return { success: true as const, data: await api<{ destination: string }>("/auth/2fa/disable/request", { method: "POST", auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function disableTwoFactor(code: string) {
  try { await api("/auth/2fa/disable", { body: { code }, auth: "required" }); return { success: true as const, message: "Two-factor authentication is off" }; } catch (e) { return fail(e); }
}
