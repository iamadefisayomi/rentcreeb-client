"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { api, ApiError } from "@/lib/backend";

/** NIN + selfie check, now done by the RentCreeb backend (same as the app). Kept for older call sites. */
export interface PremblyResult {
  verificationId: string;
  faceMatchScore: number;
  verificationStatus: "verified" | "failed" | "in_review";
  rawResponse: any;
}

interface ProcessVerificationInput {
  userId: string;
  nin: string;
  image: string; // base64 data URL
}

export async function processWithPrembly({ nin, image }: ProcessVerificationInput): Promise<PremblyResult> {
  const m = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(image);
  const form = new FormData();
  form.append("nin", nin.replace(/\D/g, ""));
  form.append("consent", "true");
  form.append("selfie", new Blob([new Uint8Array(Buffer.from(m ? m[2] : image, "base64"))], { type: m?.[1] ?? "image/jpeg" }), "selfie.jpg");
  try {
    const out = await api("/verification/nin", { method: "POST", body: form, auth: "required" });
    revalidatePath(Routes.dashboard["account management"]["account information"]);
    return { verificationId: out.ninLast3 ? `nin-***${out.ninLast3}` : "", faceMatchScore: out.status === "verified" ? 1 : 0, verificationStatus: out.status === "verified" ? "verified" : "in_review", rawResponse: out };
  } catch (e) {
    if (e instanceof ApiError && e.code === "FACE_MISMATCH") return { verificationId: "", faceMatchScore: 0, verificationStatus: "failed", rawResponse: { message: e.message } };
    throw e;
  }
}
