"use server";

import { revalidatePath } from "next/cache";
import { errorMessage } from "@/constants";
import { api, ApiError } from "@/lib/backend";
import { toWebReview } from "@/lib/adapters";

/**
 * Reviews are shared with the app. As in the app, a review belongs to a completed inspection: the renter must have
 * inspected the property through RentCreeb first (that keeps reviews genuine).
 */
export async function getReviews(propertyId: string) {
  try {
    const { reviews } = await api(`/reviews/property/${encodeURIComponent(propertyId)}`, { query: { limit: 50 } });
    return { success: true, message: null, data: (reviews ?? []).map((r: any) => toWebReview({ ...r, property_id: propertyId })) };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

export async function addReview({ propertyId, rating, message }: { propertyId: string; rating: number; message?: string }) {
  try {
    const { property } = await api(`/properties/${encodeURIComponent(propertyId)}`, { auth: "required" });
    const { bookings } = await api("/bookings", { query: { status: "completed" }, auth: "required" });
    const { profile } = await api("/users/me", { auth: "required" });
    const mine = (bookings ?? []).filter((b: any) => (b.property_id ?? b.properties?.id) === property.id && b.tenant_id === profile.id);
    if (!mine.length) throw new Error("You can review this property after you inspect it through RentCreeb.");
    let review: any = null;
    let lastErr: unknown = null;
    for (const b of mine) {
      try {
        ({ review } = await api("/reviews", { body: { bookingId: b.id, rating: Math.round(Number(rating)), comment: message || undefined }, auth: "required" }));
        break;
      } catch (e) {
        lastErr = e;
        if (!(e instanceof ApiError && e.status === 409)) throw e; // already reviewed that inspection: try the next one
      }
    }
    if (!review) throw lastErr ?? new Error("You already reviewed this property.");
    revalidatePath(`/property/${property.slug ?? property.id}`);
    return { success: true, message: "Review added successfully", data: toWebReview({ ...review, property_id: property.id }) };
  } catch (err: any) {
    if (err instanceof ApiError && err.code === "VERIFICATION_REQUIRED") return errorMessage("Verify your identity (NIN) before leaving a review.");
    return errorMessage(err.message);
  }
}

export async function updateReview(_: { reviewId: string; rating?: number; message?: string }) {
  return errorMessage("Reviews can't be edited after posting. Contact support if something is wrong.");
}

export async function deleteReview(_reviewId: string) {
  return errorMessage("Reviews can't be deleted from the website. Contact support if you need a review removed.");
}
