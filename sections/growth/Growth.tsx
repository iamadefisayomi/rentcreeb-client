"use client";

import { useMemo, useState, useTransition } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { claimReferral, enquirePartner, type Partner } from "@/actions/growth";
import CdnImg from "@/components/CdnImg";

const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

/** Refer & earn (migration 050). */
export function ReferEarn({ data }: { data: any }) {
  const { setAlert } = useAlert();
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="flex w-full flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">Refer & earn</h1><p className="text-xs text-muted-foreground">{data.rules}</p></div>
      <div className="flex flex-col items-center gap-2 rounded-2xl bg-primary/5 p-6">
        <p className="text-xs text-muted-foreground">Your code</p>
        <p className="text-3xl font-bold tracking-widest text-primary">{data.code}</p>
        <Button variant="outline" className="h-9 text-xs" onClick={() => { navigator.clipboard.writeText(data.shareText); setAlert("Invite copied. Paste it anywhere.", "success"); }}><Copy className="mr-1 size-3.5" />Copy invite</Button>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center">
        {[["Joined", data.joined], ["Qualified", data.rewarded], ["Credits earned", data.creditsEarned]].map(([l, v]) => <div key={l} className="rounded-xl border bg-white p-3"><p className="text-lg font-bold text-slate-800">{v}</p><p className="text-[11px] text-muted-foreground">{l}</p></div>)}
      </div>
      {data.canClaim && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3">
          <p className="text-xs font-medium text-slate-800">Were you referred?</p>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Their code" className="h-9 rounded-lg border px-2 text-xs outline-none focus:border-primary" />
          <Button className="h-9 text-xs" disabled={code.trim().length < 4} loading={pending} onClick={() => start(async () => { const r = await claimReferral(code.trim()); setAlert(r.message, r.success ? "success" : "error"); })}>Add code</Button>
        </div>
      )}
      {data.referrals?.length > 0 && (
        <ul className="divide-y rounded-xl border bg-white text-xs">
          {data.referrals.map((r: any, i: number) => <li key={i} className="flex justify-between p-3"><span>{r.name}</span><span className="text-muted-foreground">{r.status === "rewarded" ? "Credits earned" : r.status === "capped" ? "Monthly limit reached" : "Joined"}</span></li>)}
        </ul>
      )}
    </div>
  );
}

const CATS: [string, string][] = [["", "All"], ["moving", "Moving"], ["cleaning", "Cleaning"], ["internet", "Internet"], ["insurance", "Insurance"], ["legal", "Legal"], ["valuation", "Valuation"], ["furniture", "Furniture"], ["security", "Security"], ["mortgage", "Mortgage"]];

/** Partner services directory (migration 050). */
export function Partners({ partners, category }: { partners: Partner[]; category: string }) {
  const { setAlert } = useAlert();
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 py-8">
      <div><h1 className="text-2xl font-semibold text-slate-800">Partner services</h1>
        <p className="text-xs text-muted-foreground">Providers RentCreeb has checked for moving in, running and protecting a home. Asking for a quote shares your name, phone and email with that provider only.</p></div>
      <div className="flex flex-wrap gap-1.5">{CATS.map(([k, l]) => <a key={k || "all"} href={k ? `?category=${k}` : "?"} className={cn("rounded-full border px-3 py-1 text-[11px]", category === k ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}>{l}</a>)}</div>
      {!partners.length && <p className="rounded-2xl border border-dashed bg-white p-10 text-center text-xs text-muted-foreground">Partners coming soon. We&apos;re onboarding vetted providers in your area.</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {partners.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 rounded-2xl border bg-white p-4">
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.logo_url ? <CdnImg w={48} src={p.logo_url} alt="" className="size-12 rounded-lg object-cover" /> : <span className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">{p.name[0]}</span>}
              <div className="flex-1"><p className="text-sm font-semibold text-slate-800">{p.name}</p><p className="text-[11px] text-muted-foreground">{CATS.find(([k]) => k === p.category)?.[1]}{p.cities?.length ? ` · ${p.cities.join(", ")}` : ""}</p>
                {p.offer && <p className="text-[11px] font-medium text-emerald-700">{p.offer}</p>}</div>
            </div>
            {p.description && <p className="text-xs text-slate-600">{p.description}</p>}
            {open === p.id ? (
              <div className="flex flex-col gap-2">
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} placeholder="What do you need, and when?" className="rounded-lg border p-2 text-xs outline-none focus:border-primary" />
                <Button className="h-9 text-xs" loading={pending} onClick={() => start(async () => { const r = await enquirePartner(p.id, note.trim() || undefined); setAlert(r.message, r.success ? "success" : "error"); if (r.success) { setOpen(null); setNote(""); } })}>Send request</Button>
              </div>
            ) : (
              <div className="flex gap-2"><Button className="h-9 text-xs" onClick={() => setOpen(p.id)}>Get a quote</Button>
                {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2 text-xs text-primary"><ExternalLink className="size-3.5" />Website</a>}</div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Yield calculator (master plan §10): estimates from the user's own figures; not advice. */
export function YieldCalculator() {
  const [v, setV] = useState({ price: 45_000_000, costs: 3_000_000, rent: 4_000_000, vacancyPct: 8, expenses: 600_000, loan: 0, loanPayments: 0 });
  const r = useMemo(() => {
    const eff = v.rent * (1 - Math.min(100, Math.max(0, v.vacancyPct)) / 100); const noi = eff - v.expenses; const total = v.price + v.costs;
    const cashIn = Math.max(0, total - v.loan); const cf = noi - v.loanPayments;
    return { gross: v.price ? (v.rent / v.price) * 100 : 0, net: total ? (noi / total) * 100 : 0, noi, cf, coc: cashIn ? (cf / cashIn) * 100 : 0, payback: cf > 0 ? cashIn / cf : null };
  }, [v]);
  const F: [keyof typeof v, string][] = [["price", "Purchase price (₦)"], ["costs", "Buying costs: legal, agency, survey, repairs (₦)"], ["rent", "Expected rent per year (₦)"], ["vacancyPct", "Vacancy (% of the year empty)"], ["expenses", "Running costs per year (₦)"], ["loan", "Loan / mortgage amount (₦)"], ["loanPayments", "Loan repayments per year (₦)"]];
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 px-3 py-8 md:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-slate-800">Rental yield calculator</h1>
        <p className="text-xs text-muted-foreground">Work out gross and net yield, net operating income and cash-on-cash return from your own figures.</p>
        {F.map(([k, l]) => (
          <label key={k} className="flex flex-col gap-1 text-xs text-slate-700">{l}
            <input inputMode="numeric" value={v[k] ? (k === "vacancyPct" ? String(v[k]) : v[k].toLocaleString("en-NG")) : ""} onChange={(e) => setV({ ...v, [k]: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })} className="h-10 rounded-lg border px-3 outline-none focus:border-primary" /></label>
        ))}
      </div>
      <aside className="flex flex-col gap-2 self-start rounded-2xl border bg-white p-5 md:sticky md:top-24">
        {[["Gross yield", `${r.gross.toFixed(1)}%`], ["Net yield", `${r.net.toFixed(1)}%`], ["Net operating income", naira(r.noi)], ["Cash flow after loan", naira(r.cf)], ["Cash-on-cash return", `${r.coc.toFixed(1)}%`], ["Cash back in", r.payback ? `${r.payback.toFixed(1)} years` : "–"]].map(([l, val]) => (
          <div key={l} className="flex justify-between border-b pb-2 text-xs last:border-0"><span className="text-muted-foreground">{l}</span><b className="text-slate-800">{val}</b></div>
        ))}
        <p className="text-[10px] text-muted-foreground">Estimates only, from the figures you enter. Not investment advice; RentCreeb does not guarantee any return.</p>
      </aside>
    </div>
  );
}
