"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";
import { errorMessage, NEXT_PUBLIC_BASE_URL } from "@/constants";
import Routes from "@/Routes";

/**
 * Plans for every role on the website (migration 046): agent, landlord, property manager, developer, investor, shortlet
 * host and artisan. Same plans, privileges and Paystack payments as the app (backend /subscriptions).
 * The backend decides prices, what each plan allows and the dates of every payment (renewals add time, plan changes
 * carry unused value over).
 */
export type Billing = "monthly" | "yearly";
export type PlanFeature = { key: string; label: string; included: boolean };
export type Audience = "agent" | "landlord" | "manager" | "developer" | "investor" | "host" | "artisan";
export type Plan = {
  id: string; code: string | null; audience: Audience; name: string; description: string | null; price_kobo: number; monthlyKobo: number; yearlyKobo: number;
  interval_days: number; listing_limit: number | null; analytics: "basic" | "full"; priority_support: boolean; features: PlanFeature[];
  limits: { listings?: number; properties?: number; units?: number; projects?: number; seats?: number; extraUnitKobo?: number } | null;
  commission_pct: number | null; isFree: boolean; contactSales: boolean;
};
export type Entitlements = {
  audience: Audience | null; needsPlan: boolean; active: boolean; isFree: boolean; expiresAt: string | null; extraUnits: number;
  limits: { listings: number | null; properties: number | null; units: number | null; projects: number | null; seats: number | null };
  usage: { listings: number; properties: number; units: number; projects: number };
  listingLimit: number | null; listingsUsed: number; analytics: "none" | "basic" | "full"; analyticsMonths: number; prioritySupport: boolean; plan: Plan | null;
};
export type MySubscription = {
  id: string; status: "active" | "expired"; billing_cycle: Billing; starts_at: string | null; expires_at: string | null; carried_days: number;
  subscription_plans: Plan | null;
};
export type Quote = {
  kind: "new" | "renewal" | "upgrade" | "downgrade"; amountKobo: number; planKobo: number; extraUnitsKobo: number; days: number; carriedDays: number; startsAt: string; expiresAt: string;
  currentPlan: { id: string; name: string; expiresAt: string } | null;
};
export type HistoryRow = {
  id: string; status: string; billing_cycle: Billing; starts_at: string | null; expires_at: string | null; carried_days: number; created_at: string;
  extra_units?: number; subscription_plans: { name: string; audience?: Audience } | null; payments: { id: string; amount_kobo: number; status: string; reference: string; paid_at: string | null }[];
};

const PAGE = Routes.dashboard["professional tools"]["my plan"];
const friendly = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.code === "VERIFICATION_REQUIRED") return "Verify your identity (NIN) before subscribing. Go to Account → Verification.";
    if (e.status === 403) return e.message || "This plan isn't available for your account type.";
  }
  return e instanceof Error ? e.message : "Something went wrong";
};

/** Everything the My Plan page needs for one plan family, in parallel. */
export async function getPlanPage(audience: Audience) {
  try {
    const [plans, current, history] = await Promise.all([
      api<{ plans: Plan[] }>("/subscriptions/plans", { query: { audience }, revalidate: 300 }),
      api<{ subscription: MySubscription | null; active: boolean; entitlements: Entitlements }>("/subscriptions/current", { query: { audience }, auth: "required" }),
      api<{ subscriptions: HistoryRow[] }>("/subscriptions/history", { auth: "required" }).catch(() => ({ subscriptions: [] as HistoryRow[] })),
    ]);
    return { success: true as const, data: { plans: plans.plans ?? [], ...current, history: history.subscriptions ?? [] } };
  } catch (e) {
    return { success: false as const, message: friendly(e) };
  }
}

export async function quotePlan(planId: string, billing: Billing, extraUnits = 0) {
  try {
    const { quote } = await api<{ quote: Quote }>("/subscriptions/quote", { body: { planId, billing, extraUnits }, auth: "required" });
    return { success: true as const, data: quote };
  } catch (e) {
    return { success: false as const, message: friendly(e) };
  }
}

/** Starts the Paystack checkout; Paystack returns to /transaction/successful, which confirms the payment. */
export async function checkoutPlan(planId: string, billing: Billing, extraUnits = 0) {
  try {
    const { payment } = await api<{ payment: { authorizationUrl: string } }>("/subscriptions/checkout", {
      body: { planId, billing, extraUnits, callbackUrl: `${NEXT_PUBLIC_BASE_URL}/transaction/successful` }, auth: "required",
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
