"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { errorMessage, NEXT_PUBLIC_BASE_URL } from "@/constants";
import Routes from "@/Routes";

/**
 * Agent plans on the website: the same plans, privileges and Paystack payments as the app (backend /subscriptions).
 * The backend decides prices, what each plan allows and the dates of every payment (renewals add time, plan changes
 * carry unused value over).
 */
export type Billing = "monthly" | "yearly";
export type PlanFeature = { key: string; label: string; included: boolean };
export type Plan = {
  id: string; name: string; description: string | null; price_kobo: number; monthlyKobo: number; yearlyKobo: number;
  interval_days: number; listing_limit: number | null; analytics: "basic" | "full"; priority_support: boolean; features: PlanFeature[];
};
export type Entitlements = {
  needsPlan: boolean; active: boolean; expiresAt: string | null; listingLimit: number | null; listingsUsed: number;
  analytics: "none" | "basic" | "full"; prioritySupport: boolean; plan: { id: string; name: string } | null;
};
export type MySubscription = {
  id: string; status: "active" | "expired"; billing_cycle: Billing; starts_at: string | null; expires_at: string | null; carried_days: number;
  subscription_plans: Plan | null;
};
export type Quote = {
  kind: "new" | "renewal" | "upgrade" | "downgrade"; amountKobo: number; days: number; carriedDays: number; startsAt: string; expiresAt: string;
  currentPlan: { id: string; name: string; expiresAt: string } | null;
};
export type HistoryRow = {
  id: string; status: string; billing_cycle: Billing; starts_at: string | null; expires_at: string | null; carried_days: number; created_at: string;
  subscription_plans: { name: string } | null; payments: { id: string; amount_kobo: number; status: string; reference: string; paid_at: string | null }[];
};

const PAGE = Routes.dashboard["professional tools"]["my plan"];
const friendly = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.code === "VERIFICATION_REQUIRED") return "Verify your identity (NIN) before subscribing. Go to Account → Verification.";
    if (e.status === 403) return "Plans are for agent accounts.";
  }
  return e instanceof Error ? e.message : "Something went wrong";
};

/** Everything the My Plan page needs, in parallel. */
export async function getPlanPage() {
  try {
    const [plans, current, history] = await Promise.all([
      api<{ plans: Plan[] }>("/subscriptions/plans", { revalidate: 300 }),
      api<{ subscription: MySubscription | null; active: boolean; entitlements: Entitlements }>("/subscriptions/current", { auth: "required" }),
      api<{ subscriptions: HistoryRow[] }>("/subscriptions/history", { auth: "required" }).catch(() => ({ subscriptions: [] as HistoryRow[] })),
    ]);
    return { success: true as const, data: { plans: plans.plans ?? [], ...current, history: history.subscriptions ?? [] } };
  } catch (e) {
    return { success: false as const, message: friendly(e) };
  }
}

export async function quotePlan(planId: string, billing: Billing) {
  try {
    const { quote } = await api<{ quote: Quote }>("/subscriptions/quote", { body: { planId, billing }, auth: "required" });
    return { success: true as const, data: quote };
  } catch (e) {
    return { success: false as const, message: friendly(e) };
  }
}

/** Starts the Paystack checkout; Paystack returns to /transaction/successful, which confirms the payment. */
export async function checkoutPlan(planId: string, billing: Billing) {
  try {
    const { payment } = await api<{ payment: { authorizationUrl: string } }>("/subscriptions/checkout", {
      body: { planId, billing, callbackUrl: `${NEXT_PUBLIC_BASE_URL}/transaction/successful` }, auth: "required",
    });
    return { success: true as const, url: payment.authorizationUrl };
  } catch (e) {
    return { success: false as const, message: friendly(e) };
  }
}

/** After Paystack: confirm the payment (activates the plan if the webhook has not yet). */
export async function confirmPlanPayment(reference: string) {
  try {
    const { status } = await api<{ status: string }>(`/payments/verify/${encodeURIComponent(reference)}`, { auth: "required" });
    revalidatePath(PAGE);
    return status === "success"
      ? { success: true as const, message: "Payment received. Your plan is active." }
      : { success: false as const, message: status === "pending" ? "Your payment is still being confirmed. Refresh in a moment." : "The payment did not go through. You have not been charged." };
  } catch (e) {
    return { success: false as const, message: friendly(e) };
  }
}

/** The current plan in the older shape the dashboard home reads (null when there is none, or not a lister). */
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
