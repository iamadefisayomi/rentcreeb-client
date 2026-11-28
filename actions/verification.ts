"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";
import Routes from "@/Routes";

/**
 * Identity (NIN) verification on the website: the same backend checks as the app (/verification), so a user
 * verified here is verified in the app too. Selfies arrive as data URLs from the camera and are sent as files.
 */
export type VerificationState = {
  status: "unverified" | "partially_verified" | "verified";
  ninVerified: boolean;
  inReview: boolean;
  attemptsUsed: number;
  attemptsRemaining: number | null; // null = paid checks (no cap)
  feeKobo: number;                  // 0 = free
  paidChecks: number;               // paid for, not used yet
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
      },
    };
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : "Could not load your verification status" };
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

function dataUrlToBlob(dataUrl: string) {
  const m = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(dataUrl);
  if (!m) throw new Error("The selfie could not be read. Please take it again.");
  const bytes = Buffer.from(m[2], "base64");
  if (bytes.length > 8 * 1024 * 1024) throw new Error("The selfie is too large. Please take it again.");
  return new Blob([new Uint8Array(bytes)], { type: m[1] });
}

/** Run the NIN + selfie check. Optional details (as on the NIN slip) improve the match. */
export async function submitNinCheck(d: {
  nin: string; selfie: string; consent: boolean; firstName?: string; middleName?: string; lastName?: string; dateOfBirth?: string; gender?: "male" | "female" | "";
}): Promise<NinResult> {
  try {
    const nin = String(d.nin).replace(/\D/g, "");
    if (nin.length !== 11) return { outcome: "error", message: "Your NIN must be 11 digits." };
    if (!d.consent) return { outcome: "error", message: "Please agree to the identity check to continue." };
    const form = new FormData();
    form.append("nin", nin);
    form.append("consent", "true");
    form.append("selfie", dataUrlToBlob(d.selfie), "selfie.jpg");
    for (const k of ["firstName", "middleName", "lastName", "dateOfBirth", "gender"] as const) if (d[k]) form.append(k, String(d[k]).trim());

    const res = await api<{ status: string; message?: string }>("/verification/nin", { method: "POST", body: form, auth: "required" });
    revalidatePath(PAGE);
    revalidatePath(Routes.dashboard.home);
    if (res?.status === "in_review") return { outcome: "in_review", message: res.message ?? "Our team will review your check and confirm by email, usually within 24 hours." };
    return { outcome: "verified", message: "Your identity is verified. You now have full access to RentCreeb." };
  } catch (e) {
    if (e instanceof ApiError) {
      const det = (e.details ?? {}) as { attemptsRemaining?: number; feeKobo?: number };
      if (e.code === "ALREADY_VERIFIED") return { outcome: "verified", message: "Your identity is already verified." };
      if (e.code === "FACE_MISMATCH") return { outcome: "mismatch", message: "We could not match your selfie to your NIN record.", attemptsRemaining: det.attemptsRemaining };
      if (e.code === "NIN_NOT_FOUND" || e.status === 404) return { outcome: "not_found", message: "We could not find that NIN. Please check the number and try again.", attemptsRemaining: det.attemptsRemaining };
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
