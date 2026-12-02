"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";

/**
 * Paid promotions on the website (migration 047): same products, credits and Paystack payments as the app.
 * Listing boosts / featured / premium / spotlight / area top, developer campaigns and featured artisans.
 */
export type PromoTarget = "listing" | "project" | "artisan";
export type PromoProduct = {
  id: string; code: string; target: PromoTarget; kind: string; name: string; description: string | null; price_kobo: number;
  duration_days: number; credits: number; on_homepage: boolean; contact_sales: boolean;
};
export type MyPromotion = {
  id: string; target: PromoTarget; target_id: string; targetTitle: string | null; area: string | null; status: string; paid_with: string;
  starts_at: string | null; ends_at: string | null; price_kobo: number; promotion_products: { name: string; kind: string } | null;
  listedIn?: string | null; targetArea?: string | null; targetLive?: boolean; views?: number; viewsBefore?: number;
};
type R<T> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({
  success: false, message: e instanceof ApiError && e.code === "VERIFICATION_REQUIRED" ? "Verify your identity (NIN) first. Go to Account → Verification." : e instanceof Error ? e.message : "Something went wrong",
  code: e instanceof ApiError ? e.code : undefined,
});
const PAGE = "/dashboard/tools/promotions";

export async function getPromoProducts(target: PromoTarget): Promise<R<PromoProduct[]>> {
  try { return { success: true, data: (await api<{ products: PromoProduct[] }>("/promotions/products", { query: { target }, revalidate: 300 })).products }; } catch (e) { return fail(e); }
}
export async function getMyPromotions(): Promise<R<{ promotions: MyPromotion[]; credits: number; planCreditsLeft: number }>> {
  try { return { success: true, data: await api("/promotions/mine", { auth: "required" }) }; } catch (e) { return fail(e); }
}
/** Boost with a credit → live now; anything else → the Paystack page (back to My promotions). */
export async function buyPromotion(b: { productId: string; targetId?: string; area?: string; useCredit?: boolean }): Promise<R<{ payUrl: string | null }>> {
  try {
    const r = await api<{ payment: { authorizationUrl: string } | null }>("/promotions", { body: { ...b, callbackUrl: `${NEXT_PUBLIC_BASE_URL}${PAGE}?paid=1` }, auth: "required" });
    revalidatePath(PAGE);
    return { success: true, data: { payUrl: r.payment?.authorizationUrl ?? null }, message: r.payment ? undefined : "Your boost is live" };
  } catch (e) { return fail(e); }
}
export async function getSpotlight(): Promise<{ listings: any[]; projects: any[] }> {
  try { return await api("/promotions/spotlight", { revalidate: 60 }); } catch { return { listings: [], projects: [] }; }
}

/** Pay for a promotion left unpaid: returns the Paystack page (back to My promotions). */
export async function payPromotion(id: string): Promise<R<{ payUrl: string }>> {
  try {
    const r = await api<{ payment: { authorizationUrl: string } }>(`/promotions/${encodeURIComponent(id)}/pay`, { body: { callbackUrl: `${NEXT_PUBLIC_BASE_URL}${PAGE}?paid=1` }, auth: "required" });
    return { success: true, data: { payUrl: r.payment.authorizationUrl } };
  } catch (e) { return fail(e); }
}
/** Remove a promotion that was never paid for. */
export async function removePromotion(id: string): Promise<R<null>> {
  try { await api(`/promotions/${encodeURIComponent(id)}`, { method: "DELETE", auth: "required" }); revalidatePath(PAGE); return { success: true, data: null, message: "Removed" }; } catch (e) { return fail(e); }
}
