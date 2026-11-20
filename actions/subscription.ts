"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { errorMessage, NEXT_PUBLIC_BASE_URL } from "@/constants";
import { api, ApiError } from "@/lib/backend";

/**
 * Agent plans and inspection payments go through the RentCreeb backend (same plans, payments and bookings as the
 * app). Paystack returns the payer to this website; the pages read the result from the backend.
 */

const friendly = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.code === "VERIFICATION_REQUIRED") return "Verify your identity (NIN) first. Go to Account → Verification.";
    if (e.status === 403 && /role|forbidden/i.test(e.message)) return "Only agent accounts can subscribe to a plan.";
  }
  return e instanceof Error ? e.message : "Something went wrong";
};

/** Plans in the shape the plan page used from Paystack (amount in kobo, plan_code = backend plan id). */
export async function getSubscriptionPlans() {
  try {
    const { plans } = await api("/subscriptions/plans", { auth: "none" });
    return {
      success: true,
      data: (plans ?? []).map((p: any) => ({
        id: p.id, plan_code: p.id, name: p.name, amount: Number(p.price_kobo), interval: "monthly", currency: "NGN",
        description: p.listing_limit == null ? "Unlimited live listings" : `Up to ${p.listing_limit} live listings`,
        listingLimit: p.listing_limit, is_deleted: false, is_archived: false,
      })),
      message: "",
    };
  } catch (err) {
    return { ...errorMessage(friendly(err)), data: [] };
  }
}

export async function getCurrentUserSubscription() {
  try {
    const { subscription, active } = await api("/subscriptions/current", { auth: "required" });
    if (!subscription) return { success: true, data: null, message: "" };
    const plan = subscription.subscription_plans ?? {};
    const interval = subscription.billing_cycle === "yearly" ? "annually" : "monthly";
    return {
      success: true,
      data: {
        id: subscription.id,
        subscription_code: subscription.id,
        status: active ? "active" : subscription.status === "active" ? "expired" : subscription.status,
        plan: { name: plan.name ?? "Plan", interval, plan_code: plan.id },
        amount: Number(subscription.amount_kobo ?? plan.price_kobo ?? 0),
        interval,
        expiresAt: subscription.expires_at,
        next_payment_date: subscription.expires_at,
        createdAt: subscription.created_at,
      },
      message: "",
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return { success: true, data: null, message: "" }; // not an agent
    return errorMessage(friendly(err));
  }
}

export async function initSubTransaction({ plan, amount }: { plan: string; amount: number }) {
  try {
    if (!plan || plan === "free") throw new Error("The free plan needs no payment.");
    const current = await getCurrentUserSubscription();
    if (current.data?.status === "active") throw new Error(`Your ${current.data.plan.name} plan is still active until ${new Date(current.data.expiresAt).toDateString()}.`);
    const { payment } = await api("/subscriptions/checkout", {
      body: { planId: plan, billing: "monthly", callbackUrl: `${NEXT_PUBLIC_BASE_URL}/api/paystack` },
      auth: "required",
    });
    void amount; // the price comes from the plan on the server
    return { success: true, message: "", data: { authorization_url: payment.authorizationUrl, reference: payment.reference, access_code: payment.accessCode } };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

export async function verifySubTransaction(reference: string) {
  try {
    if (!reference || typeof reference !== "string") throw new Error("Invalid transaction.");
    const { status } = await api(`/payments/verify/${encodeURIComponent(reference)}`, { auth: "required" });
    if (status !== "success") throw new Error("Transaction not successful.");
    const sub = await getCurrentUserSubscription();
    const { profile } = await api("/users/me", { auth: "required" });
    revalidatePath(Routes.dashboard["professional tools"]["my plan"]);
    return {
      success: true,
      data: { reference, name: sub.data?.plan?.name ?? "Plan", amount: sub.data?.amount ?? 0, currency: "₦", paid_at: new Date().toISOString(), email: profile.email },
      message: "",
    };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** Plans are paid one period at a time and never charge again automatically, so there is nothing to cancel. */
export async function cancelSubscription() {
  try {
    const sub = await getCurrentUserSubscription();
    if (!sub.data || sub.data.status !== "active") throw new Error("You do not have an active subscription.");
    revalidatePath(Routes.dashboard["professional tools"]["my plan"]);
    return { success: true, message: `Your plan will not renew. It stays active until ${new Date(sub.data.expiresAt).toDateString()}.` };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

/** "2026-03-17" + "12:51" in Lagos time → ISO. */
const lagosTime = (date: string, time?: string) => new Date(`${date}T${/^\d{2}:\d{2}$/.test(time ?? "") ? time : "10:00"}:00+01:00`).toISOString();

async function bookInspection(propertyId: string, date: string, time: string | undefined, query: Record<string, string>) {
  const { property } = await api(`/properties/${encodeURIComponent(propertyId)}`);
  const qs = new URLSearchParams({ propertyId: property.id, ...query }).toString();
  const { booking, payment } = await api("/bookings", {
    body: { propertyId: property.id, scheduledAt: lagosTime(date, time), callbackUrl: `${NEXT_PUBLIC_BASE_URL}/api/paystack/inspection/verify?${qs}` },
    auth: "required",
  });
  return { booking, payment, property };
}

export async function payForInspection(propertyId: string) {
  try {
    if (!propertyId) throw new Error("Invalid property ID");
    const day = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
    const { payment } = await bookInspection(propertyId, day, "10:00", { date: day, time: "10:00" });
    return { success: true, data: { authorization_url: payment.authorizationUrl, reference: payment.reference }, message: "" };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

export async function verifyInspectionPayment(reference: string, propertyId: string) {
  try {
    if (!reference || !propertyId) throw new Error("Invalid request parameters");
    const { status } = await api(`/payments/verify/${encodeURIComponent(reference)}`, { auth: "required" });
    if (status !== "success") throw new Error("Transaction not successful");
    const { bookings } = await api("/bookings", { query: { status: "paid,confirmed" }, auth: "required" });
    const { property } = await api(`/properties/${encodeURIComponent(propertyId)}`);
    const booking = (bookings ?? []).find((b: any) => b.property_id === property.id);
    const { profile } = await api("/users/me", { auth: "required" });
    return {
      success: true,
      data: { reference, amount: booking ? Number(booking.amount_kobo) / 100 : 0, currency: "₦", paid_at: new Date().toISOString(), email: profile.email, propertyId: property.id, booking },
      message: "",
    };
  } catch (err) {
    return errorMessage(friendly(err));
  }
}

export async function initInspectionPayment({ propertyId, renterEmail: _email, inspectionDate, message: renterMessage, inspectionTime }: { propertyId: string; renterEmail: string; inspectionDate: string; message?: string; inspectionTime: string }): Promise<{ success: boolean; data: any; message: string }> {
  try {
    const { payment, property } = await bookInspection(propertyId, inspectionDate, inspectionTime, { date: inspectionDate, time: inspectionTime, message: renterMessage ?? "" });
    // The renter's note goes to the agent as an enquiry message.
    if (renterMessage?.trim()) {
      try {
        const { conversation } = await api("/conversations/open", { body: { contextType: "property", contextId: property.id }, auth: "required" });
        await api(`/conversations/${conversation.id}/messages`, { body: { body: `Inspection request for ${inspectionDate} at ${inspectionTime}: ${renterMessage.trim()}` }, auth: "required" });
      } catch { /* the booking matters more than the note */ }
    }
    return { success: true, data: { authorization_url: payment.authorizationUrl, reference: payment.reference }, message: "" };
  } catch (err) {
    return { success: false, message: friendly(err), data: null };
  }
}

/** The success page is shown for a payment that belongs to the signed-in user and went through. */
export async function validateInspectionSuccess(reference: string) {
  try {
    const { status } = await api(`/payments/verify/${encodeURIComponent(reference)}`, { auth: "required" });
    return { success: status === "success" };
  } catch {
    return { success: false };
  }
}
