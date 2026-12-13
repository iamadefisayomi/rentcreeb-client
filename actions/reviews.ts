"use server";

import { revalidatePath } from "next/cache";
import { errorMessage } from "@/constants";
import { api, ApiError, getMyProfile } from "@/lib/backend";
import { toWebReview } from "@/lib/adapters";
import { propertyPath } from "@/lib/listingUrl";

/**
 * Reviews are shared with the app. As in the app, a review belongs to a completed inspection: the tenant must have
 * inspected the property through RentCreeb first (that keeps reviews genuine).
 */
export async function getReviews(propertyId: string) {
  try {
    const { reviews } = await api(`/reviews/property/${encodeURIComponent(propertyId)}`, { query: { limit: 50 }, revalidate: 60 });
    return { success: true, message: null, data: (reviews ?? []).map((r: any) => toWebReview({ ...r, property_id: propertyId })) };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

/** Recent well-rated reviews for the testimonials section (public, cached for 5 minutes). */
export async function getFeaturedReviews(limit = 6) {
  try {
    const { reviews } = await api("/reviews/featured", { query: { limit }, revalidate: 300 });
    return (reviews ?? []).map((r: any) => ({
      id: r.id as string,
      name: [r.reviewer?.first_name, r.reviewer?.last_name?.[0] ? `${r.reviewer.last_name[0]}.` : null].filter(Boolean).join(" ") || "RentCreeb tenant",
      location: r.properties?.area ?? "",
      rating: Number(r.rating) || 5,
      feedback: String(r.comment ?? "").trim(),
    }));
  } catch {
    return []; // endpoint not deployed yet, or backend unreachable: the caller shows placeholders
  }
}

export async function addReview({ propertyId, rating, message }: { propertyId: string; rating: number; message?: string }) {
  try {
    // The backend picks the inspection to attach the review to (same rule as the app).
    const { property } = await api(`/properties/${encodeURIComponent(propertyId)}`);
    const { review } = await api("/reviews", { body: { propertyId: property.id, rating: Math.round(Number(rating)), comment: message || undefined }, auth: "required" });
    revalidatePath("/property/[slug]", "page"); // listing addresses carry the title, so refresh the route, not one path
    return { success: true, message: "Review added successfully", data: toWebReview({ ...review, property_id: property.id }) };
  } catch (err: any) {
    if (err instanceof ApiError && err.code === "VERIFICATION_REQUIRED") return errorMessage("Verify your identity (NIN) before leaving a review.");
    if (err instanceof ApiError && err.status === 400 && /bookingId/i.test(err.message)) return errorMessage("You can review this property after you inspect it through RentCreeb.");
    return errorMessage(err.message);
  }
}

/** "Helpful" on a review: toggles the signed-in user's vote, returns the new count. */
export async function toggleReviewHelpful(reviewId: string) {
  try {
    const out = await api(`/reviews/${encodeURIComponent(reviewId)}/helpful`, { method: "POST", auth: "required" });
    return { success: true, message: null, data: { helpful: !!out.helpful, helpfulCount: Number(out.helpfulCount ?? 0) } };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

/** Report a review to RentCreeb moderators. */
export async function flagReview(reviewId: string, reason?: string) {
  try {
    await api(`/reviews/${encodeURIComponent(reviewId)}/flag`, { method: "POST", body: { reason }, auth: "required" });
    return { success: true, message: "Thanks, our team will take a look.", data: null };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

/** The listing's agent answers a review (one reply per review; sending again replaces it). */
export async function replyToReview(reviewId: string, reply: string, propertySlug?: string) {
  try {
    if (!reply?.trim()) throw new Error("Write a reply first");
    const { review } = await api(`/reviews/${encodeURIComponent(reviewId)}/reply`, { body: { reply: reply.trim() }, auth: "required" });
    if (propertySlug) revalidatePath("/property/[slug]", "page");
    return { success: true, message: "Reply posted", data: { reply: review.reply as string, repliedAt: review.replied_at as string } };
  } catch (err: any) {
    if (err instanceof ApiError && err.status === 403) return errorMessage("Only the agent for this listing can reply.");
    return errorMessage(err.message);
  }
}

export async function updateReview(_: { reviewId: string; rating?: number; message?: string }) {
  return errorMessage("Reviews can't be edited after posting. Contact support if something is wrong.");
}

export async function deleteReview(_reviewId: string) {
  return errorMessage("Reviews can't be deleted from the website. Contact support if you need a review removed.");
}

// ── Dashboard → Reviews (same data and filters as the app's "My Reviews") ──
export type DashboardReview = {
  id: string; name: string; avatar: string | null; date: string; rating: number; comment: string; helpful: number; flagged: boolean;
  photo: string | null; reply: string | null; repliedAt: string | null; propertyTitle: string | null; propertyArea: string | null; propertyHref: string | null; mine: boolean;
};
export type ReviewSummary = { count: number; average: number; distribution: { stars: number; percent: number }[] };

/** Agents, landlords and estate managers see reviews they received (with the backend's rating summary); tenants see the reviews they wrote. */
export async function getDashboardReviews() {
  try {
    const profile = await getMyProfile();
    const agent = ["agent", "landlord", "estate_manager"].includes(profile.role);
    const all: any[] = [];
    let summary: ReviewSummary | null = null;
    for (let page = 1; page <= 4; page++) {
      const out = await api(agent ? "/reviews/received" : "/reviews/mine", { query: { page, limit: 50 }, auth: "required" });
      if (page === 1 && out.summary) summary = { count: out.summary.total ?? 0, average: Number(out.summary.average ?? 0), distribution: out.summary.distribution ?? [] };
      all.push(...(out.reviews ?? []));
      if ((out.reviews ?? []).length < 50) break;
    }
    const me = [profile.first_name, profile.last_name].filter(Boolean).join(" ");
    const data: DashboardReview[] = all.map((r) => {
      const who = agent ? r.reviewer : profile;
      const media = [...(r.properties?.property_media ?? [])].sort((a: any, b: any) => a.position - b.position);
      const last = who?.last_name ? `${String(who.last_name)[0]}.` : "";
      return {
        id: r.id,
        name: agent ? [who?.first_name, last].filter(Boolean).join(" ") || "Tenant" : me || "You",
        avatar: who?.avatar_url ?? null,
        date: r.created_at, rating: Number(r.rating), comment: r.comment ?? "", helpful: Number(r.helpful_count ?? 0), flagged: Number(r.flag_count ?? 0) > 0,
        photo: media[0]?.url ?? null, reply: r.reply ?? null, repliedAt: r.replied_at ?? null,
        propertyTitle: r.properties?.title ?? null, propertyArea: r.properties?.area ?? null,
        propertyHref: r.properties ? propertyPath({ id: r.properties.id, title: r.properties.title, area: r.properties.area }) : null, mine: !agent,
      };
    });
    if (!summary && data.length) {
      const avg = data.reduce((t, r) => t + r.rating, 0) / data.length;
      summary = { count: data.length, average: +avg.toFixed(1), distribution: [5, 4, 3, 2, 1].map((st) => ({ stars: st, percent: Math.round((data.filter((r) => r.rating === st).length / data.length) * 100) })) };
    }
    return { success: true, message: null, data, summary, canReply: agent };
  } catch (err: any) {
    return { ...errorMessage(err.message), data: [] as DashboardReview[], summary: null as ReviewSummary | null, canReply: false };
  }
}

export async function reviewAction(id: string, action: "helpful" | "flag" | "reply", text?: string) {
  try {
    if (action === "reply") await api(`/reviews/${id}/reply`, { body: { reply: String(text ?? "").trim() }, auth: "required" });
    else if (action === "flag") await api(`/reviews/${id}/flag`, { body: { reason: text || "Reported from the website" }, auth: "required" });
    else await api(`/reviews/${id}/helpful`, { method: "POST", auth: "required" });
    return { success: true, message: action === "reply" ? "Reply posted" : action === "flag" ? "Thanks, we will look into it" : "Marked as helpful", data: null };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}
