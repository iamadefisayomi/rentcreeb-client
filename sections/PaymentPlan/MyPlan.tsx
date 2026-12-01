"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { Check, Crown, Info, Lock, Minus, Plus, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { AUDIENCE_LABEL, AUDIENCE_LEAD, usageLines } from "@/lib/plans";
import { checkoutPlan, quotePlan, type Audience, type Billing, type Entitlements, type HistoryRow, type MySubscription, type Plan, type Quote } from "@/actions/plans";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const date = (d: string | null | undefined) => (d ? dayjs(d).format("D MMM YYYY") : "—");

type Props = {
  audience: Audience; tabs: Audience[]; plans: Plan[]; subscription: MySubscription | null; active: boolean; entitlements: Entitlements; history: HistoryRow[];
  verified: boolean; notice: { ok: boolean; text: string } | null;
};

/**
 * Dashboard → Plan & billing (every role, migration 046): current plan with usage against its limits, the plans of this
 * family (free, paid, enterprise) with monthly / yearly (= 10 × monthly) prices, checkout with an exact quote, history.
 */
export default function MyPlan({ audience, tabs, plans, subscription, active, entitlements, history, verified, notice }: Props) {
  const [billing, setBilling] = useState<Billing>(subscription?.billing_cycle ?? "monthly");
  const [chosen, setChosen] = useState<Plan | null>(null);
  const current = entitlements.plan;
  const daysLeft = active && entitlements.expiresAt ? Math.max(0, dayjs(entitlements.expiresAt).diff(dayjs(), "day")) : 0;
  const lines = usageLines(entitlements);
  const paid = plans.filter((p) => !p.isFree && !p.contactSales);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">Plan & billing</h1>
        <p className="text-xs text-muted-foreground">{AUDIENCE_LEAD[audience]} Same plan on the website and in the app.</p>
      </div>
      {tabs.length > 1 && (
        <div className="flex gap-1.5">
          {tabs.map((t) => <Link key={t} href={`?audience=${t}`} className={cn("rounded-full px-3 py-1.5 text-[11px] font-medium", t === audience ? "bg-primary text-white" : "bg-slate-100 text-slate-600")}>{AUDIENCE_LABEL[t]} plans</Link>)}
        </div>
      )}

      {notice && <p className={cn("rounded-xl border p-3 text-xs", notice.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800")}>{notice.text}</p>}
      {!verified && (
        <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <ShieldCheck className="size-4 shrink-0" /> Verify your identity before buying a plan. <Link href="/dashboard/account/verification" className="font-medium underline">Verify now</Link>
        </p>
      )}

      {/* Current plan */}
      <section className="grid gap-4 rounded-2xl border bg-white p-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Crown className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-slate-800">{current?.name ?? "Free"} plan</h2>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600")}>{active ? "Active" : "Free"}</span>
            {current?.commission_pct != null && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">{Number(current.commission_pct)}% booking commission</span>}
          </div>
          <p className="text-xs text-muted-foreground">
            {active ? <>Active until <b className="text-slate-700">{date(entitlements.expiresAt)}</b> ({daysLeft} day{daysLeft === 1 ? "" : "s"} left). Plans don&apos;t renew automatically; when one ends you move to the free plan and keep everything you have.</>
              : "You're on the free plan. Upgrade any time; you can't go over your plan's limits, but nothing you already have is removed."}
          </p>
          {current && <ul className="grid gap-1.5 sm:grid-cols-2">{current.features.map((f) => <Feature key={f.key} f={f} />)}</ul>}
        </div>
        <div className="flex flex-col justify-center gap-3 rounded-xl bg-slate-50 p-4">
          {lines.length ? lines.map((u) => {
            const full = u.limit != null && u.used >= u.limit;
            return (
              <div key={u.label} className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">{u.label}</span><b className={full ? "text-amber-600" : "text-slate-800"}>{u.used} / {u.limit ?? "unlimited"}</b></div>
                {u.limit != null && u.limit > 0 && <div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className={cn("h-full rounded-full", full ? "bg-amber-500" : "bg-primary")} style={{ width: `${Math.min(100, (u.used / u.limit) * 100)}%` }} /></div>}
              </div>
            );
          }) : <p className="text-[11px] text-muted-foreground">{audience === "host" ? "Your commission applies to every completed booking (the stay only; never cleaning or deposit)." : "No capacity limits on this plan family."}</p>}
          {active && current && !current.isFree && !current.contactSales && <Button className="mt-1 h-9 text-[11px]" disabled={!verified} onClick={() => setChosen(current)}>Renew {current.name}</Button>}
        </div>
      </section>

      {/* Billing toggle */}
      {paid.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xs font-semibold text-slate-800">{active ? "Change or renew your plan" : "Choose a plan"}</h2>
          <div className="flex rounded-full bg-slate-100 p-1 text-[11px]">
            {(["monthly", "yearly"] as const).map((b) => (
              <button key={b} type="button" onClick={() => setBilling(b)} className={cn("rounded-full px-3 py-1.5 font-medium", billing === b ? "bg-white text-slate-800 shadow-sm" : "text-muted-foreground")}>
                {b === "monthly" ? "Monthly" : "Yearly · 2 months free"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((p) => {
          const mine = current?.id === p.id;
          const price = billing === "yearly" ? p.yearlyKobo : p.monthlyKobo;
          return (
            <div key={p.id} className={cn("flex flex-col gap-3 rounded-2xl border bg-white p-5", mine && "border-emerald-400 ring-1 ring-emerald-200")}>
              <div className="flex items-start justify-between gap-2">
                <div><p className="text-sm font-semibold text-slate-800">{p.name}</p>{p.description && <p className="text-[11px] text-muted-foreground">{p.description}</p>}</div>
                {mine && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Current</span>}
              </div>
              {p.contactSales ? <p className="text-lg font-bold text-slate-800">Custom pricing</p>
                : p.isFree ? <p className="text-2xl font-bold text-slate-800">Free</p>
                : <p className="text-2xl font-bold text-slate-800">{naira(price)}<span className="text-xs font-normal text-muted-foreground">/{billing === "yearly" ? "year" : "month"}</span></p>}
              {!p.isFree && !p.contactSales && billing === "yearly" && <p className="-mt-2 text-[11px] text-emerald-700">≈ {naira(Math.round(price / 12))}/month · save {naira(p.monthlyKobo * 12 - price)}</p>}
              {p.commission_pct != null && <p className="-mt-1 text-[11px] font-medium text-primary">{p.code === "host_multi" ? "Negotiated 3–5%" : `${Number(p.commission_pct)}%`} booking commission</p>}
              <ul className="flex flex-1 flex-col gap-1.5">{p.features.map((f) => <Feature key={f.key} f={f} />)}</ul>
              {p.contactSales ? <Button asChild variant="outline" className="h-9 text-[11px]"><Link href={`/contact-us?topic=${encodeURIComponent(`${p.name} (${AUDIENCE_LABEL[audience]})`)}`}>Talk to us</Link></Button>
                : p.isFree ? (mine ? <p className="text-center text-[11px] text-muted-foreground">Included for everyone</p> : null)
                : <Button variant={mine ? "outline" : "default"} className="h-9 text-[11px]" disabled={!verified} onClick={() => setChosen(p)}>{mine ? "Renew" : active ? `Switch to ${p.name}` : `Choose ${p.name}`}</Button>}
            </div>
          );
        })}
      </div>
      <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />Prices include VAT. Renewing early adds the new period on top; switching plans turns unused time into extra days on the new plan.</p>

      <History rows={history.filter((h) => !h.subscription_plans?.audience || h.subscription_plans.audience === audience)} />
      <CheckoutDialog plan={chosen} billing={billing} onClose={() => setChosen(null)} />
    </div>
  );
}

function Feature({ f }: { f: { label: string; included: boolean } }) {
  return (
    <li className={cn("flex items-start gap-1.5 text-xs", f.included ? "text-slate-700" : "text-slate-400 line-through")}>
      {f.included ? <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" /> : <X className="mt-0.5 size-3.5 shrink-0" />}{f.label}
    </li>
  );
}

function CheckoutDialog({ plan, billing, onClose }: { plan: Plan | null; billing: Billing; onClose: () => void }) {
  const [q, setQ] = useState<Quote | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [extra, setExtra] = useState(0);
  const perUnit = Number(plan?.limits?.extraUnitKobo ?? 0);
  useEffect(() => {
    if (!plan) return;
    let live = true; setQ(null); setErr("");
    quotePlan(plan.id, billing, extra).then((r) => { if (!live) return; if (r.success) setQ(r.data); else setErr(r.message); });
    return () => { live = false; };
  }, [plan, billing, extra]);
  useEffect(() => { setExtra(0); }, [plan]);
  const pay = async () => {
    if (!plan) return;
    setBusy(true);
    const r = await checkoutPlan(plan.id, billing, extra);
    if (r.success) { window.location.href = r.url; return; }
    setBusy(false); setErr(r.message);
  };
  return (
    <Dialog open={!!plan} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-sm">{plan ? `${plan.name} · ${billing === "yearly" ? "yearly (2 months free)" : "monthly"}` : ""}</DialogTitle>
          <DialogDescription className="text-xs">Check the details, then pay securely with Paystack.</DialogDescription>
        </DialogHeader>
        {perUnit > 0 && (
          <div className="flex flex-col gap-2 rounded-xl border p-3 text-xs">
            <p className="font-medium text-slate-800">Extra units</p>
            <p className="text-[11px] text-muted-foreground">{plan?.limits?.units} units included. Add more at {naira(perUnit)} per unit per month.</p>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" className="size-8" aria-label="Fewer extra units" onClick={() => setExtra(Math.max(0, extra - 5))}><Minus className="size-3.5" /></Button>
              <b>{extra}</b>
              <Button variant="outline" size="icon" className="size-8" aria-label="More extra units" onClick={() => setExtra(Math.min(5000, extra + 5))}><Plus className="size-3.5" /></Button>
              <span className="text-[11px] text-muted-foreground">= {(plan?.limits?.units ?? 0) + extra} units</span>
            </div>
          </div>
        )}
        {err && <p className="rounded-lg bg-red-50 p-2 text-xs text-red-700">{err}</p>}
        {!q && !err && <p className="text-xs text-muted-foreground">Working out your price…</p>}
        {q && (
          <div className="flex flex-col gap-1.5 text-xs">
            <div className="flex justify-between"><span className="text-muted-foreground">{plan?.name}</span><span>{naira(q.planKobo ?? q.amountKobo)}</span></div>
            {q.extraUnitsKobo > 0 && <div className="flex justify-between"><span className="text-muted-foreground">{extra} extra units</span><span>{naira(q.extraUnitsKobo)}</span></div>}
            <div className="flex justify-between border-t pt-1.5 font-semibold"><span>Total</span><span>{naira(q.amountKobo)}</span></div>
            <p className="text-[11px] text-muted-foreground">
              {q.kind === "renewal" ? `Renewal: adds ${q.days} days after your current plan ends (${date(q.expiresAt)}).`
                : q.carriedDays ? `Starts now and runs to ${date(q.expiresAt)}, including ${q.carriedDays} days for the unused time on ${q.currentPlan?.name}.`
                : `Starts now and runs to ${date(q.expiresAt)}.`}
            </p>
          </div>
        )}
        <Button className="h-10 text-xs" disabled={!q} loading={busy} onClick={pay}><Lock className="mr-1 size-3.5" />Pay {q ? naira(q.amountKobo) : ""}</Button>
      </DialogContent>
    </Dialog>
  );
}

function History({ rows }: { rows: HistoryRow[] }) {
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-2 rounded-2xl border bg-white p-5">
      <h2 className="text-xs font-semibold text-slate-800">History</h2>
      <ul className="flex flex-col divide-y text-xs">
        {rows.map((h) => {
          const paid = h.payments?.find((p) => p.status === "success");
          return (
            <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span><b className="text-slate-800">{h.subscription_plans?.name ?? "Plan"}</b> · {h.billing_cycle}{h.extra_units ? ` · +${h.extra_units} units` : ""} · {date(h.starts_at)} → {date(h.expires_at)}</span>
              <span className="text-muted-foreground">{paid ? naira(paid.amount_kobo) : "—"} · {h.status}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
