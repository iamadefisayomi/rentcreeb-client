"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";
import Routes from "@/Routes";

/**
 * Identity (NIN) verification on the website: the same backend checks as the app (/verification), so a user
 * verified here is verified in the app too. The NIN, selfie and liveness check run on ninja.ng's secure page: we start
 * a check, send the person there, and ninja.ng brings them back to /dashboard/account/verification/complete.
 */
export type NinCheck = { id: string; status: "pending" | "verified" | "in_review" | "failed"; url: string | null; expiresAt: string | null; reason: string | null; message: string | null; at?: string };
export type VerificationState = {
  status: "unverified" | "partially_verified" | "verified";
  ninVerified: boolean;
  inReview: boolean;
  attemptsUsed: number;
  attemptsRemaining: number | null; // null = paid checks (no cap)
  feeKobo: number;                  // 0 = free
  paidChecks: number;               // paid for, not used yet
  pending: NinCheck | null;         // started on ninja.ng, not finished
  last: NinCheck | null;            // latest finished check
  profile: { firstName: string; lastName: string; dateOfBirth: string }; // prefills the check form
  provider: "bytid" | "ninja";      // bytid: NIN typed here, then Bytid's face check; ninja: ninja.ng's page
};

export type NinResult =
  | { outcome: "verified"; message: string }
  | { outcome: "in_review"; message: string }
  | { outcome: "mismatch"; message: string; attemptsRemaining?: number }
  | { outcome: "not_found"; message: string; attemptsRemaining?: number }
  | { outcome: "payment_required"; message: string; feeKobo: number }
  | { outcome: "locked"; message: string }
  | { outcome: "error"; message: string };

const PAGE = Routes.dashboard["account management"].verification;

export async function getVerification(): Promise<{ success: true; data: VerificationState } | { success: false; message: string }> {
  try {
    const [s, { profile }] = await Promise.all([
      api<any>("/verification/status", { auth: "required" }),
      api<{ profile: any }>("/users/me", { auth: "required" }),
    ]);
    return {
      success: true,
      data: {
        status: s.status ?? "unverified", ninVerified: !!profile?.nin_verified, inReview: !!s.inReview,
        attemptsUsed: Number(s.attemptsUsed ?? 0), attemptsRemaining: s.attemptsRemaining ?? null,
        feeKobo: Number(s.fee?.feeKobo ?? 0), paidChecks: Number(s.fee?.paidChecks ?? 0),
        pending: s.pending ?? null, last: s.last ?? null, provider: s.provider === "bytid" ? "bytid" : "ninja",
        profile: { firstName: profile?.first_name ?? "", lastName: profile?.last_name ?? "", dateOfBirth: profile?.date_of_birth ? String(profile.date_of_birth).slice(0, 10) : "" },
      },
    };
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : "Could not load your verification status" };
  }
}

/** Back from Paystack: confirm the payment with Paystack straight away (the webhook can be slow or missing). */
export async function confirmNinPayment(reference: string): Promise<{ success: true } | { success: false; message: string }> {
  if (!/^[\w-]{6,80}$/.test(reference)) return { success: false, message: "We could not read the payment reference. Refresh the page." };
  try {
    const out = await api<{ status: string }>(`/payments/verify/${encodeURIComponent(reference)}`, { auth: "required" });
    if (out.status === "success") return { success: true };
    return { success: false, message: out.status === "pending" ? "Your payment is still processing. Refresh this page in a minute." : "The payment did not go through. You have not been charged; please try again." };
  } catch (e) {
    return { success: false, message: e instanceof Error ? e.message : "We could not confirm your payment. Refresh the page." };
  }
}

/** Paid checks: start a Paystack payment (or confirm one is already waiting). Paystack returns to the verification page. */
export async function payForNinCheck(): Promise<{ success: true; url: string | null } | { success: false; message: string }> {
  try {
    const out = await api<{ payment?: { authorizationUrl: string }; alreadyPaid?: boolean }>("/verification/nin/pay", {
      body: { callbackUrl: `${NEXT_PUBLIC_BASE_URL}${PAGE}?paid=1` }, auth: "required",
    });
    return { success: true, url: out.alreadyPaid ? null : out.payment?.authorizationUrl ?? null };
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : "Could not start the payment" };
  }
}

/** Start a NIN check on ninja.ng. Returns the secure page to send the person to. */
export async function startNinCheck(d: {
  consent: boolean; nin?: string; firstName: string; middleName?: string; lastName: string; dateOfBirth: string; returnUrl?: string;
}): Promise<{ outcome: "redirect"; url: string } | NinResult> {
  try {
    if (!d.consent) return { outcome: "error", message: "Please agree to the identity check to continue." };
    if (!d.firstName?.trim() || !d.lastName?.trim() || !d.dateOfBirth) return { outcome: "error", message: "Enter your first name, last name and date of birth as on your NIN slip." };
    const body: Record<string, string | boolean> = { consent: true };
    for (const k of ["nin", "firstName", "middleName", "lastName", "dateOfBirth", "returnUrl"] as const) if (d[k]) body[k] = String(d[k]).trim();
    const res = await api<{ check: NinCheck }>("/verification/nin/start", { method: "POST", body, auth: "required" });
    if (!res.check?.url) return { outcome: "error", message: "We could not open the verification page. Please try again." };
    return { outcome: "redirect", url: res.check.url };
  } catch (e) {
    if (e instanceof ApiError) {
      const det = (e.details ?? {}) as { feeKobo?: number };
      if (e.code === "ALREADY_VERIFIED") return { outcome: "verified", message: "Your identity is already verified." };
      if (e.code === "PAYMENT_REQUIRED" || e.status === 402) return { outcome: "payment_required", message: e.message, feeKobo: Number(det.feeKobo ?? 0) };
      if (e.code === "VERIFICATION_LOCKED" || e.status === 429) return { outcome: "locked", message: "You have used all your automatic attempts. Ask for a manual review below." };
      return { outcome: "error", message: e.message };
    }
    return { outcome: "error", message: e instanceof Error ? e.message : "Verification failed. Please try again." };
  }
}

/** Manual review: an ID document (photo or PDF) and optionally the NIN and a selfie. Sent as multipart from the page. */
export async function requestManualReview(form: FormData): Promise<{ success: boolean; message: string }> {
  try {
    const doc = form.get("document");
    if (!(doc instanceof File) || !doc.size) return { success: false, message: "Attach a photo or PDF of your NIN slip, ID card or passport." };
    if (doc.size > 8 * 1024 * 1024) return { success: false, message: "The document must be under 8MB." };
    const out = new FormData();
    out.append("document", doc, doc.name || "document");
    out.append("documentType", String(form.get("documentType") || "other"));
    const nin = String(form.get("nin") || "").replace(/\D/g, "");
    if (nin.length === 11) out.append("nin", nin);
    const note = String(form.get("note") || "").trim();
    if (note) out.append("note", note.slice(0, 500));
    await api("/verification/manual-request", { method: "POST", body: out, auth: "required" });
    revalidatePath(PAGE);
    return { success: true, message: "Sent for review. Our team will check your document and confirm by email." };
  } catch (e) {
    return { success: false, message: e instanceof Error ? e.message : "Could not send your request" };
  }
}
