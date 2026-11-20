import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { api, ApiError } from "@/lib/backend";

/**
 * NIN + selfie verification now runs in the RentCreeb backend (the same check as the app), so a user verified on
 * the website is verified in the app too. The response keeps the shape this page used before.
 */
export interface PremblyResult {
  verificationId: string;
  faceMatchScore: number;
  verificationStatus: "verified" | "failed" | "in_review";
  rawResponse: any;
}

export async function POST(req: NextRequest) {
  try {
    const body: { nin?: string; image?: string } = await req.json();
    if (!body.nin || !body.image) return NextResponse.json({ error: "nin and image are required" }, { status: 400 });
    const m = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(body.image);
    const mime = m?.[1] ?? "image/jpeg";
    const bytes = Buffer.from(m ? m[2] : body.image, "base64");

    const form = new FormData();
    form.append("nin", String(body.nin).replace(/\D/g, ""));
    form.append("consent", "true");
    form.append("selfie", new Blob([new Uint8Array(bytes)], { type: mime }), "selfie.jpg");

    let out: any;
    try {
      out = await api("/verification/nin", { method: "POST", body: form, auth: "required" });
    } catch (e) {
      if (e instanceof ApiError && e.code === "FACE_MISMATCH") {
        return NextResponse.json({ verificationId: "", faceMatchScore: 0, verificationStatus: "failed", rawResponse: { message: e.message, details: e.details } } satisfies PremblyResult);
      }
      if (e instanceof ApiError && e.code === "ALREADY_VERIFIED") {
        return NextResponse.json({ verificationId: "", faceMatchScore: 1, verificationStatus: "verified", rawResponse: { message: e.message } } satisfies PremblyResult);
      }
      throw e;
    }
    revalidatePath(Routes.dashboard["account management"]["account information"]);
    const result: PremblyResult = {
      verificationId: out.ninLast3 ? `nin-***${out.ninLast3}` : "",
      faceMatchScore: out.status === "verified" ? 1 : 0,
      verificationStatus: out.status === "verified" ? "verified" : "in_review",
      rawResponse: out,
    };
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("NIN verification error:", error?.message);
    return NextResponse.json({ error: error?.message ?? "Verification failed" }, { status: error instanceof ApiError ? error.status : 500 });
  }
}
