"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import { CalendarClock, Check, CreditCard, Crown, Info, Lock, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { checkoutPlan, quotePlan, type Billing, type Entitlements, type HistoryRow, type MySubscription, type Plan, type Quote } from "@/actions/plans";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const date = (d: string | null | undefined) => (d ? dayjs(d).format("D MMM YYYY") : "—");

type Props = {
  plans: Plan[]; subscription: MySubscription | null; active: boolean; entitlements: Entitlements; history: HistoryRow[];
  verified: boolean; notice: { ok: boolean; text: string } | null;
};

/** Dashboard → My plan: current plan and privileges, plans with monthly/yearly prices, checkout with an exact quote, history. */
export default function MyPlan({ plans, subscription, active, entitlements, history, verified, notice }: Props) {
  const [billing, setBilling] = useState<Billing>(subscription?.billing_cycle ?? "monthly");
  const [chosen, setChosen] = useState<Plan | null>(null);
  const current = active ? subscription?.subscription_plans ?? null : null;
  const daysLeft = active && subscription?.expires_at ? Math.max(0, dayjs(subscription.expires_at).diff(dayjs(), "day")) : 0;
  const currentMonthly = current ? current.monthlyKobo : 0;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">My plan</h1>
        <p className="text-xs text-muted-foreground">Your plan sets how many listings you can publish and what you get. Same plan on the website and in the app.</p>
      </div>

      {notice && <p className={cn("rounded-xl border p-3 text-xs", notice.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800")}>{notice.text}</p>}
      {!verified && (
        <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <ShieldCheck className="size-4 shrink-0" /> Verify your identity before subscribing. <Link href="/dashboard/account/verification" className="font-medium underline">Verify now</Link>
        </p>
      )}

      {/* Current plan */}
      <section className="grid gap-4 rounded-2xl border bg-white p-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Crown className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-slate-800">{current ? `${current.name} plan` : "No active plan"}</h2>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", active ? "bg-emerald-50 text-emerald-700" : subscription ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600")}>
              {active ? "Active" : subscription ? "Expired" : "Not subscribed"}
            </span>
          </div>
          {active ? (
            <p className="text-xs text-muted-foreground">
              Billed {subscription?.billing_cycle === "yearly" ? "yearly" : "monthly"} · active until <b className="text-slate-700">{date(subscription?.expires_at)}</b> ({daysLeft} day{daysLeft === 1 ? "" : "s"} left).
              Plans don&apos;t renew automatically.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">{subscription ? `Your plan ended on ${date(subscription.expires_at)}. Your listings are hidden until you renew.` : "Choose a plan below to start listing properties."}</p>
          )}
          {current && (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {current.features.map((f) => <Feature key={f.key} f={f} />)}
            </ul>
          )}
        </div>
        <div className="flex flex-col justify-center gap-2 rounded-xl bg-slate-50 p-4">
          <p className="text-[11px] text-muted-foreground">Listings used</p>
          <p className="text-lg font-semibold text-slate-800">{entitlements.listingsUsed}{entitlements.listingLimit != null ? ` / ${entitlements.listingLimit}` : ""}<span className="ml-1 text-[11px] font-normal text-muted-foreground">{entitlements.listingLimit == null && active ? "unlimited" : ""}</span></p>
          {entitlements.listingLimit != null && entitlements.listingLimit > 0 && (
            <div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className={cn("h-full rounded-full", entitlements.listingsUsed >= entitlements.listingLimit ? "bg-amber-500" : "bg-primary")} style={{ width: `${Math.min(100, (entitlements.listingsUsed / entitlements.listingLimit) * 100)}%` }} /></div>
          )}
          <p className="text-[10px] text-muted-foreground">Counts listings waiting for review and live listings.</p>
          {active && current && <Button className="mt-1 h-9 text-[11px]" disabled={!verified} onClick={() => setChosen(current)}>Renew {current.name}</Button>}
        </div>
      </section>

      {/* Billing toggle */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-semibold text-slate-800">{active ? "Change or renew your plan" : "Choose a plan"}</h2>
        <div className="flex rounded-full border bg-white p-0.5 text-[11px] font-medium" role="radiogroup" aria-label="Billing">
          {(["monthly", "yearly"] as const).map((b) => (
            <button key={b} type="button" role="radio" aria-checked={billing === b} onClick={() => setBilling(b)}
              className={cn("rounded-full px-3 py-1.5 capitalize transition-colors", billing === b ? "bg-primary text-white" : "text-slate-600")}>
              {b}{b === "yearly" && <span className={cn("ml-1 rounded-full px-1.5 text-[9px]", billing === b ? "bg-white/20" : "bg-emerald-50 text-emerald-700")}>save 20%</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Plans */}
      <section className="grid gap-3 md:grid-cols-3">
        {plans.map((p, i) => {
          const isCurrent = current?.id === p.id;
          const price = billing === "yearly" ? p.yearlyKobo : p.monthlyKobo;
          const label = !active ? "Choose plan" : isCurrent ? "Renew" : p.monthlyKobo > currentMonthly ? "Upgrade" : "Switch plan";
          const popular = plans.length >= 3 && i === 1;
          return (
            <div key={p.id} className={cn("relative flex flex-col gap-3 rounded-2xl border bg-white p-5", isCurrent && "border-primary ring-1 ring-primary", popular && !isCurrent && "border-primary/40")}>
              {(isCurrent || popular) && <span className={cn("absolute -top-2.5 left-5 rounded-full px-2 py-0.5 text-[10px] font-medium", isCurrent ? "bg-primary text-white" : "bg-primary/10 text-primary")}>{isCurrent ? "Your plan" : "Most popular"}</span>}
              <div>
                <h3 className="text-sm font-semibold text-slate-800">{p.name}</h3>
                {p.description && <p className="text-[11px] text-muted-foreground">{p.description}</p>}
              </div>
              <p className="text-2xl font-semibold text-slate-900">{naira(price)}<span className="text-[11px] font-normal text-muted-foreground"> / {billing === "yearly" ? "year" : "month"}</span></p>
              {billing === "yearly" && <p className="-mt-2 text-[10px] text-emerald-700">That&apos;s {naira(p.yearlyKobo / 12)} a month, {naira(p.monthlyKobo * 12 - p.yearlyKobo)} less than monthly.</p>}
              <ul className="flex flex-1 flex-col gap-1.5">{p.features.map((f) => <Feature key={f.key} f={f} />)}</ul>
              <Button className="h-10 text-xs" variant={isCurrent ? "outline" : "default"} disabled={!verified} onClick={() => setChosen(p)}>{label}</Button>
            </div>
          );
        })}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          [CalendarClock, "No automatic charges", "Each payment covers one month or year. We remind you before your plan ends."],
          [CreditCard, "Renew any time", "Renewing early adds the new period after your current end date. No days are lost."],
          [Info, "Change plans fairly", "Switching plans starts the new plan now and turns your unused days into extra days on it."],
        ].map(([Icon, t, b]) => {
          const I = Icon as typeof Info;
          return <div key={t as string} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3"><I className="mt-0.5 size-4 shrink-0 text-primary" /><span><span className="block text-[11px] font-semibold text-slate-800">{t as string}</span><span className="text-[10px] text-muted-foreground">{b as string}</span></span></div>;
        })}
      </section>

      <History rows={history} />

      <CheckoutDialog plan={chosen} billing={billing} onClose={() => setChosen(null)} />
    </div>
  );
}

function Feature({ f }: { f: { label: string; included: boolean } }) {
  return (
    <li className={cn("flex items-start gap-1.5 text-[11px]", f.included ? "text-slate-700" : "text-slate-400 line-through")}>
      {f.included ? <Check className="mt-px size-3.5 shrink-0 text-emerald-600" /> : <X className="mt-px size-3.5 shrink-0" />}{f.label}
    </li>
  );
}

const KIND: Record<Quote["kind"], string> = { new: "New plan", renewal: "Renewal", upgrade: "Upgrade", downgrade: "Plan change" };

function CheckoutDialog({ plan, billing, onClose }: { plan: Plan | null; billing: Billing; onClose: () => void }) {
  const [q, setQ] = useState<Quote | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [paying, start] = useTransition();
  useEffect(() => {
    setQ(null); setErr(null);
    if (!plan) return;
    let live = true;
    quotePlan(plan.id, billing).then((r) => { if (!live) return; if (r.success) setQ(r.data); else setErr(r.message); });
    return () => { live = false; };
  }, [plan, billing]);

  const pay = () => start(async () => {
    if (!plan) return;
    const r = await checkoutPlan(plan.id, billing);
    if (!r.success) return void setErr(r.message);
    window.location.href = r.url;
  });

  return (
    <Dialog open={!!plan} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-sm">{plan ? `${plan.name} · ${billing}` : ""}</DialogTitle>
          <DialogDescription className="text-xs">Check the details, then pay securely with Paystack.</DialogDescription>
        </DialogHeader>
        {err ? <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{err}</p> : !q ? <p className="py-6 text-center text-xs text-muted-foreground">Working out your price…</p> : (
          <div className="flex flex-col gap-3">
            <dl className="divide-y rounded-xl border px-3 text-xs">
              {[
                ["Type", KIND[q.kind]],
                ["You pay today", naira(q.amountKobo)],
                ["Starts", q.kind === "renewal" && q.currentPlan ? `After your current plan (${date(q.currentPlan.expiresAt)})` : "Immediately"],
                ...(q.carriedDays > 0 && q.kind !== "renewal" ? [["Carried over", `${q.carriedDays} day${q.carriedDays === 1 ? "" : "s"} from your ${q.currentPlan?.name} plan`]] : []),
                ["Active until", date(q.expiresAt)],
              ].map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium text-slate-800">{v}</dd></div>)}
            </dl>
            {q.kind === "downgrade" && <p className="text-[11px] text-amber-700">Your new plan may allow fewer listings. Listings over the new limit stay live, but you can&apos;t add more until you are under it.</p>}
            <Button className="h-11 text-xs" loading={paying} onClick={pay}><Lock className="mr-1 size-3.5" /> Pay {naira(q.amountKobo)}</Button>
            <p className="text-center text-[10px] text-muted-foreground">One-time payment. Nothing renews automatically.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function History({ rows }: { rows: HistoryRow[] }) {
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-2 rounded-2xl border bg-white p-5">
      <h2 className="text-xs font-semibold text-slate-800">Plan history</h2>
      <ul className="divide-y">
        {rows.map((r) => {
          const paid = r.payments?.find((p) => p.status === "success");
          return (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
              <span className="min-w-0">
                <span className="block font-medium text-slate-800">{r.subscription_plans?.name ?? "Plan"} · {r.billing_cycle}</span>
                <span className="block text-[11px] text-muted-foreground">{date(r.starts_at)} – {date(r.expires_at)}{r.carried_days > 0 ? ` · includes ${r.carried_days} carried-over days` : ""}</span>
              </span>
              <span className="text-right">
                <span className="block font-semibold text-slate-800">{paid ? naira(paid.amount_kobo) : "—"}</span>
                {paid && <Link href={`/dashboard/engagement/transactions/${paid.id}`} className="text-[10px] text-primary hover:underline">Receipt</Link>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
