"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { errorMessage, NEXT_PUBLIC_BASE_URL } from "@/constants";
import { api, ApiError, getMyProfile } from "@/lib/backend";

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
    const profile = await getMyProfile();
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
