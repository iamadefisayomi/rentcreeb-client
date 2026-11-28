"use server";

import { api, fail, getMyProfile } from "@/lib/backend";

/** Payments made by the signed-in user (subscriptions, inspection fees, rent, bills…), from the RentCreeb backend. */
export type TransactionStatus = "success" | "pending" | "failed" | "refunded";
export type Transaction = {
  id: string;
  reference: string;
  purpose: string;
  title: string;
  subtitle: string | null;
  /** The agent / landlord / artisan the payment went to, when there is one. */
  counterparty: string | null;
  amount: number; // naira
  status: TransactionStatus;
  channel: string | null;
  date: string;
};
export type TransactionDetail = Transaction & {
  description: string | null;
  property: { id: string; title: string; address: string } | null;
  counterparty: string | null;
  counterpartyRole: string | null;
  bookingStatus: string | null;
  payerEmail: string;
  userId: string;
  planName: string | null;
  validFrom: string | null;
  validTo: string | null;
};

const PURPOSE: Record<string, string> = {
  subscription: "Subscription", inspection: "Inspection Booking", rent: "Rent Payment", rentsave: "RentKeepa Deposit",
  job_escrow: "Repair Job Payment", job_topup: "Repair Job Top-up", bill: "Bill Payment",
  utility: "Airtime, Data & Utilities", wallet_topup: "Wallet Top-up", nin_verification: "NIN Verification",
};
const statusOf = (s: string): TransactionStatus => (s === "success" ? "success" : s === "pending" ? "pending" : s === "refunded" || s === "reversed" ? "refunded" : "failed");
const channelLabel = (c?: string | null) =>
  !c ? null : c === "card" ? "Card" : c === "bank_transfer" || c === "bank" ? "Bank Transfer" : c === "ussd" ? "USSD" : c === "wallet" ? "Wallet" : c.replace(/_/g, " ").replace(/\b\w/g, (x) => x.toUpperCase());

function toRow(p: any): Transaction {
  const base = PURPOSE[p.purpose] ?? "Payment";
  return {
    id: p.id,
    reference: p.reference,
    purpose: p.purpose,
    title: p.subtitle && p.purpose !== "subscription" ? `${base} - ${p.subtitle}` : base,
    subtitle: p.subtitle ?? null,
    counterparty: p.counterparty ?? null,
    amount: Math.round(Number(p.amount_kobo ?? 0) / 100),
    status: statusOf(p.status),
    channel: channelLabel(p.channel),
    date: p.paid_at ?? p.created_at,
  };
}

/** Up to 200 most recent payments (the page filters and searches them). */
export async function getTransactions() {
  try {
    const out: Transaction[] = [];
    for (let page = 1; page <= 4; page++) {
      const { payments, hasMore } = await api("/payments", { query: { page, limit: 50 }, auth: "required" });
      out.push(...(payments ?? []).map(toRow));
      if (!hasMore) break;
    }
    return { success: true, message: "", data: out };
  } catch (err) {
    return { ...fail(err), data: [] as Transaction[] };
  }
}

export async function getTransaction(id: string) {
  try {
    const [{ receipt: p, context: ctx }, profile] = await Promise.all([
      api(`/payments/${encodeURIComponent(id)}/receipt`, { auth: "required" }),
      getMyProfile(),
    ]);
    let planName: string | null = null, validFrom: string | null = null, validTo: string | null = null;
    if (p.purpose === "subscription") {
      const { subscription } = await api("/subscriptions/current", { auth: "required" }).catch(() => ({ subscription: null }));
      if (subscription && (!p.subscription_id || subscription.id === p.subscription_id)) {
        planName = subscription.subscription_plans?.name ?? null;
        validFrom = subscription.starts_at ?? null;
        validTo = subscription.expires_at ?? null;
      }
    }
    const row = toRow({ ...p, subtitle: ctx?.property?.title ?? null });
    const data: TransactionDetail = {
      ...row,
      title: ctx?.title ?? row.title,
      description: ctx?.description ?? null,
      property: ctx?.property ?? null,
      counterparty: ctx?.counterparty ?? row.counterparty,
      counterpartyRole: ctx?.counterpartyRole ?? null,
      bookingStatus: ctx?.bookingStatus ?? null,
      payerEmail: profile.email ?? "",
      userId: profile.id,
      planName: planName ?? (p.purpose === "subscription" ? ctx?.description?.split(" · ")[0] ?? null : null),
      validFrom,
      validTo,
    };
    return { success: true, message: "", data };
  } catch (err) {
    return { ...fail(err), data: null as TransactionDetail | null };
  }
}

/** The payment Paystack just returned for (success pages), found by its reference. */
export async function getTransactionByReference(reference: string) {
  try {
    if (!reference) throw new Error("Missing reference");
    await api(`/payments/verify/${encodeURIComponent(reference)}`, { auth: "required" }).catch(() => undefined); // make sure it is confirmed
    const { payments } = await api("/payments", { query: { page: 1, limit: 50 }, auth: "required" });
    const p = (payments ?? []).find((x: any) => x.reference === reference);
    if (!p) throw new Error("We could not find that payment on your account.");
    return getTransaction(p.id);
  } catch (err) {
    return { ...fail(err), data: null as TransactionDetail | null };
  }
}
