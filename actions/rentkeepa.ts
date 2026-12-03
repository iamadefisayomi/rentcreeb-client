"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { errorMessage, NEXT_PUBLIC_BASE_URL } from "@/constants";
import Routes from "@/Routes";

/**
 * RentKeepa on the website: the same rent goals, savings and readiness as the app (backend /rentkeepa).
 * Amounts are kobo, as in the API. The maths (target, readiness, recommended contribution) lives in the backend.
 */
export type RentKeepaFrequency = "daily" | "weekly" | "monthly" | "custom" | "flexible";
export type RentFrequency = "annual" | "biannual" | "quarterly" | "monthly" | "other";
export type RentKeepaStatus = "completed" | "ahead" | "on_track" | "behind" | "overdue" | "no_deadline";
export type RentKeepaInsights = {
  targetKobo: number; heldKobo: number; externalSavedKobo: number; savedKobo: number; remainingKobo: number; progressPercent: number;
  dueDate: string | null; daysRemaining: number | null; monthsRemaining: number | null; recommendedKobo: number; recommendedPer: string;
  expectedByNowKobo: number | null; consistencyPercent: number | null; status: RentKeepaStatus; catchUpExtraKobo: number; message?: string;
};
export type RentKeepaPlan = {
  id: string; name: string; status: "active" | "paused" | "completed" | "cancellation_pending" | "cancelled"; frequency: RentKeepaFrequency; interval_days: number | null;
  cancelled_at?: string | null; funds_choice?: "wallet" | "keep" | null;
  funds_return_status?: "not_requested" | "pending" | "successful" | "failed" | "reversed"; funds_return_kobo?: number | null;
  contribution_kobo: number; saved_kobo: number; target_kobo: number; rent_kobo: number | null; rent_frequency: RentFrequency;
  external_saved_kobo: number; extras_kobo: number; extras_note: string | null; target_date: string | null; reminders_enabled: boolean;
  created_at: string; insights: RentKeepaInsights;
};
export type RentKeepaHistoryItem = {
  id: string; kind: "deposit" | "withdrawal" | "apply_to_rent" | "cancel_return" | "clear_return"; amountKobo: number;
  status: "successful" | "pending" | "failed" | "reversed" | "cancelled"; reference: string; date: string;
};
export type GoalInput = {
  name?: string; rentKobo: number; rentFrequency: RentFrequency; dueDate: string; alreadySavedKobo?: number;
  extrasKobo?: number; extrasNote?: string; frequency: RentKeepaFrequency; intervalDays?: number; contributionKobo?: number;
};

const PAGE = Routes.dashboard.engagement.rentkeepa;
const friendly = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.code === "VERIFICATION_REQUIRED") return "Verify your identity (NIN) to use RentKeepa. Go to Account → Verification.";
    if (e.status === 403) return "RentKeepa is for tenants. Switch to your tenant role under My roles to save towards rent.";
  }
  return e instanceof Error ? e.message : "Something went wrong";
};

export async function getRentKeepa() {
  try {
    const { plans } = await api<{ plans: RentKeepaPlan[] }>("/rentkeepa", { auth: "required" });
    // The current goal is the latest active / paused one (then completed); cancelled goals are listed as past goals.
    const ended = (p: RentKeepaPlan) => p.status === "cancelled" || p.status === "cancellation_pending";
    const live = plans.filter((p) => !ended(p));
    const plan = live.find((p) => p.status !== "completed") ?? live[0] ?? null;
    const past = plans.filter(ended);
    const history = plan ? (await api<{ items: RentKeepaHistoryItem[] }>(`/rentkeepa/${plan.id}/history`, { auth: "required" })).items : [];
    return { success: true as const, message: null, data: { plans, plan, past, history } };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** Live numbers for the goal form; nothing is saved. */
export async function previewRentKeepa(b: { rentKobo: number; extrasKobo?: number; alreadySavedKobo?: number; dueDate?: string; frequency: RentKeepaFrequency; intervalDays?: number }) {
  try {
    const { plan } = await api<{ plan: RentKeepaInsights }>("/rentkeepa/preview", { body: b, auth: "required" });
    return { success: true as const, message: null, data: plan };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

export async function createRentKeepaGoal(input: GoalInput) {
  try {
    const { plan } = await api<{ plan: RentKeepaPlan }>("/rentkeepa", { body: input, auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, message: "Your rent goal is set", data: plan };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

export async function updateRentKeepaGoal(id: string, patch: Partial<Omit<GoalInput, "dueDate">> & { dueDate?: string | null; status?: "active" | "paused"; remindersEnabled?: boolean }) {
  try {
    const { plan } = await api<{ plan: RentKeepaPlan }>(`/rentkeepa/${encodeURIComponent(id)}`, { method: "PATCH", body: patch, auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, message: "Goal updated", data: plan };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** Starts a Paystack deposit; Paystack brings the payer back to the RentKeepa page. */
export async function depositToRentKeepa(id: string, amountKobo: number) {
  try {
    const { payment } = await api<{ payment: { authorizationUrl: string; reference: string } }>(`/rentkeepa/${encodeURIComponent(id)}/contribute`, {
      body: { amountKobo, callbackUrl: `${NEXT_PUBLIC_BASE_URL}${PAGE}?deposit=1` }, auth: "required",
    });
    return { success: true as const, message: null, data: { url: payment.authorizationUrl } };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** Moves savings to the RentCreeb wallet (the bank withdrawal happens from the wallet in the app). */
export async function withdrawFromRentKeepa(id: string, amountKobo: number) {
  try {
    await api(`/rentkeepa/${encodeURIComponent(id)}/withdraw`, { body: { amountKobo }, auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, message: "Moved to your RentCreeb wallet", data: null };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/**
 * Cancel a rent goal (no penalty, any time). Savings are never lost: "wallet" returns them to the RentCreeb wallet
 * (credited only once the move succeeds), "keep" leaves them on the cancelled goal.
 */
export async function cancelRentKeepaGoal(id: string, fundsChoice: "wallet" | "keep") {
  try {
    const r = await api<{ returnedKobo: number; fundsReturnStatus: string }>(`/rentkeepa/${encodeURIComponent(id)}/cancel`, { body: { fundsChoice }, auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, message: "Goal cancelled", data: r };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** Try again to return a cancelled goal's savings to the wallet. */
export async function retryRentKeepaReturn(id: string) {
  try {
    const r = await api<{ returnedKobo: number; fundsReturnStatus: string }>(`/rentkeepa/${encodeURIComponent(id)}/cancel/retry`, { method: "POST", auth: "required" });
    revalidatePath(PAGE);
    return r.fundsReturnStatus === "failed" ? errorMessage("We still couldn't return your savings. Please try again shortly or contact Support.") : { success: true as const, message: "Savings returned to your wallet", data: r };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** Mark a goal achieved (contributions and reminders stop; savings stay available for rent). */
export async function completeRentKeepaGoal(id: string) {
  try {
    await api(`/rentkeepa/${encodeURIComponent(id)}/complete`, { method: "POST", auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, message: "Goal marked complete" };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** Clear progress (start over): savings go to the wallet (never erased), progress resets to 0%, the goal stays. */
export async function clearRentKeepaGoal(id: string) {
  try {
    const r = await api<{ returnedKobo: number }>(`/rentkeepa/${encodeURIComponent(id)}/clear`, { method: "POST", auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, message: r.returnedKobo > 0 ? `Progress cleared. ₦${Math.round(r.returnedKobo / 100).toLocaleString("en-NG")} is now in your RentCreeb wallet.` : "Progress cleared" };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}
