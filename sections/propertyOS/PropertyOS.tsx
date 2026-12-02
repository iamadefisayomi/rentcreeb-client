"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { acknowledgeHandover, agreementAnswer, answerDevPayment, authorizationAction, cancelReservation, confirmAllocation, contractUrl, expenseDecision, payInstallment, payReservation, reserveUnit, signPurchase, statementAnswer } from "@/actions/propertyOS";

const naira = (k: number) => `₦${Math.round(Number(k ?? 0) / 100).toLocaleString("en-NG")}`;
const Row = ({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) => <div className="flex justify-between gap-3 py-1 text-xs"><span className="text-muted-foreground">{k}</span><span className={cn("text-right text-slate-800", strong && "font-semibold")}>{v}</span></div>;
const Pill = ({ s, tone }: { s: string; tone?: "ok" | "warn" | "bad" }) => <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", tone === "ok" ? "bg-emerald-50 text-emerald-700" : tone === "warn" ? "bg-amber-50 text-amber-700" : tone === "bad" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600")}>{s.replace(/_/g, " ")}</span>;
function useRun() {
  const { setAlert } = useAlert(); const router = useRouter(); const [pending, start] = useTransition();
  const run = (fn: () => Promise<any>, after?: (r: any) => void) => start(async () => {
    const r = await fn();
    if (!r.success) { setAlert(r.message, "error"); return; }
    if (r.data?.payUrl) { window.location.href = r.data.payUrl; return; }
    if (r.message) setAlert(r.message, "success");
    after?.(r); router.refresh();
  });
  return { run, pending, router };
}

/** Live unit availability on a project page; signed-in buyers reserve here. */
export function UnitGrid({ data, signedIn }: { data: any; signedIn: boolean }) {
  const { run, pending, router } = useRun();
  const [filter, setFilter] = useState<"available" | "all">("available");
  const units = (data?.units ?? []).filter((u: any) => filter === "all" || u.status === "available");
  const open = data?.project?.reservationsOpen;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-2"><h2 className="text-sm font-semibold text-slate-800">Units and plots</h2>
        <div className="flex gap-1">{(["available", "all"] as const).map((k) => <button key={k} onClick={() => setFilter(k)} className={cn("rounded-full border px-3 py-1 text-[11px]", filter === k ? "border-primary bg-primary/10 text-primary" : "text-slate-600")}>{k === "available" ? "Available" : "All"}</button>)}</div></div>
      {!open && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">This project isn’t taking new reservations right now.</p>}
      {data?.project?.reservationFeeKobo ? <p className="text-[11px] text-muted-foreground">Reservation fee {naira(data.project.reservationFeeKobo)}, held by RentCreeb until your purchase contract is confirmed. {data.project.refundPolicy ?? ""}</p> : null}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {units.map((u: any) => (
          <div key={u.id} className={cn("flex flex-col gap-1 rounded-xl border bg-white p-3 text-xs", u.status !== "available" && "opacity-50")}>
            <span className="font-semibold text-slate-800">{u.kind === "plot" ? "Plot " : ""}{u.unit_no}</span>
            <span className="text-muted-foreground">{u.kind === "plot" ? `${u.plot_width_m ?? "?"} × ${u.plot_length_m ?? "?"} m` : `${u.bedrooms ?? "-"} bed${u.size_sqm ? ` · ${u.size_sqm} m²` : ""}`}</span>
            <span className="font-medium text-slate-800">{naira(u.price_kobo)}</span>
            {u.status === "available" && open ? (signedIn
              ? <Button size="sm" disabled={pending} onClick={() => run(() => reserveUnit(u.id), (r) => { router.push(`/dashboard/engagement/purchases${r.data.status === "awaiting_payment" ? "?pay=" + r.data.id : ""}`); })}>Reserve</Button>
              : <Link href="/signin" className="text-center text-[11px] text-primary">Sign in to reserve</Link>) : <Pill s={u.status} />}
          </div>
        ))}
      </div>
      {!units.length && <p className="rounded-xl border border-dashed bg-white p-6 text-center text-xs text-muted-foreground">No units to show.</p>}
      {data?.note && <p className="text-[10px] text-muted-foreground">{data.note}</p>}
    </section>
  );
}

export function ReservationActions({ r }: { r: any }) {
  const { run, pending } = useRun();
  return (
    <div className="flex gap-2">
      {r.status === "awaiting_payment" && <Button size="sm" disabled={pending} onClick={() => run(() => payReservation(r.id))}>Pay {naira(r.fee_kobo)} fee</Button>}
      {["awaiting_payment", "reserved", "pending_approval"].includes(r.status) && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => cancelReservation(r.id))}>Cancel</Button>}
    </div>
  );
}

/** Buyer view of one purchase: agreement, plan, payments, allocation, construction, handover. */
export function PurchaseView({ data, paid }: { data: any; paid: boolean }) {
  const { run, pending } = useRun(); const { setAlert } = useAlert();
  const s = data.sale; const b = data.balance;
  const [why, setWhy] = useState<Record<string, string>>({});
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div><Link href="/dashboard/engagement/purchases" className="text-[11px] text-primary">← My purchases</Link><h1 className="text-sm font-semibold text-slate-800">{s.dev_units?.unit_no} · {s.dev_projects?.name}</h1></div>
      {paid && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Payment received. It will show below once Paystack confirms it.</p>}
      <section className="rounded-2xl border bg-white p-4">
        <Row k="Contract value" v={naira(s.contract_value_kobo)} strong /><Row k="Paid (confirmed)" v={naira(b.paidKobo)} /><Row k="Outstanding" v={naira(b.outstandingKobo)} />{b.overdueKobo ? <Row k="Overdue" v={<span className="text-red-700">{naira(b.overdueKobo)}</span>} /> : null}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-primary" style={{ width: `${b.planKobo ? Math.round((b.paidKobo / b.planKobo) * 100) : 0}%` }} /></div>
      </section>
      <section className="flex flex-col gap-2 rounded-2xl border bg-white p-4">
        <h2 className="text-xs font-semibold text-slate-800">Purchase agreement</h2>
        {s.contract_path ? <button className="w-fit text-xs text-primary hover:underline" onClick={async () => { const r = await contractUrl(s.id); if (r.success) window.open(r.data.url, "_blank", "noopener"); else setAlert(r.message, "error"); }}>Open the agreement</button> : <p className="text-xs text-muted-foreground">Not uploaded yet.</p>}
        {s.status === "contract_pending" && <><p className="text-[11px] text-muted-foreground">Read it fully before signing. Ask a lawyer about anything unclear.</p><Button size="sm" className="w-fit" disabled={pending} onClick={() => run(() => signPurchase(s.id))}>I’ve read it and agree: sign</Button></>}
        {s.buyer_signed_at && <p className="text-[11px] text-muted-foreground">You signed on {new Date(s.buyer_signed_at).toLocaleDateString("en-NG")} (version {s.contract_version}).</p>}
      </section>
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-1 text-xs font-semibold text-slate-800">Payment plan</h2>
        {(data.installments ?? []).map((i: any) => (
          <div key={i.id} className="flex items-center justify-between gap-2 border-b py-2 text-xs last:border-0">
            <div><p className="font-medium text-slate-800">{i.label}</p><p className="text-muted-foreground">Due {i.due_on} · {naira(i.amount_kobo)}{Number(i.paid_kobo) ? ` · paid ${naira(i.paid_kobo)}` : ""}</p></div>
            {!["paid", "waived"].includes(i.status) && ["active", "contract_pending", "approved"].includes(s.status) ? <Button size="sm" disabled={pending} onClick={() => run(() => payInstallment(s.id, i.id))}>Pay</Button> : <Pill s={i.status} tone={i.status === "paid" ? "ok" : i.status === "overdue" ? "bad" : undefined} />}
          </div>
        ))}
      </section>
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-1 text-xs font-semibold text-slate-800">Payments</h2>
        {(data.payments ?? []).map((p: any) => (
          <div key={p.id} className="flex flex-col gap-1 border-b py-2 text-xs last:border-0">
            <div className="flex justify-between"><span>{naira(p.amount_kobo)} · {p.source === "rentcreeb" ? "Through RentCreeb" : `Offline${p.reference ? ` (${p.reference})` : ""}`}</span><Pill s={p.status} tone={p.status === "confirmed" ? "ok" : p.status === "disputed" ? "bad" : "warn"} /></div>
            {p.status === "pending_confirmation" && <div className="flex gap-2">
              <Button size="sm" disabled={pending} onClick={() => run(() => answerDevPayment(s.id, p.id, "confirm"))}>I paid this</Button>
              <input className="h-8 flex-1 rounded-lg border px-2 text-xs" placeholder="If it’s wrong, say why" value={why[p.id] ?? ""} onChange={(e) => setWhy({ ...why, [p.id]: e.target.value })} />
              <Button size="sm" variant="ghost" disabled={pending || (why[p.id] ?? "").trim().length < 5} onClick={() => run(() => answerDevPayment(s.id, p.id, "dispute", why[p.id]))}>Dispute</Button>
            </div>}
          </div>
        ))}
        <p className="mt-1 text-[10px] text-muted-foreground">Offline payments count only after both sides agree. Pay through RentCreeb for an instant receipt.</p>
      </section>
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-1 text-xs font-semibold text-slate-800">Allocation and handover</h2>
        <Row k="Allocation" v={<Pill s={s.allocation_status} />} /><Row k="Handover" v={<Pill s={s.handover_status} />} />{s.warranty_until ? <Row k="Warranty until" v={s.warranty_until} /> : null}
        <p className="text-[10px] text-muted-foreground">{data.notes?.allocation}</p>
        {s.allocation_status === "allocated" && <div className="mt-2 flex gap-2"><Button size="sm" disabled={pending} onClick={() => run(() => confirmAllocation(s.id, "confirm"))}>Confirm allocation</Button><Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => confirmAllocation(s.id, "amend"))}>Request a change</Button></div>}
        {s.handed_over_at && s.handover_status !== "handed_over" && <Button size="sm" className="mt-2" disabled={pending} onClick={() => run(() => acknowledgeHandover(s.id))}>I received my keys</Button>}
      </section>
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-1 text-xs font-semibold text-slate-800">Construction</h2>
        {!(data.construction ?? []).length ? <p className="text-xs text-muted-foreground">No published updates yet.</p> : data.construction.map((m: any) => (
          <div key={m.id} className="py-1.5 text-xs"><div className="flex justify-between"><span className="text-slate-800">{m.title}</span><span>{m.pct}%</span></div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-primary" style={{ width: `${m.pct}%` }} /></div>
            <p className="text-[10px] text-muted-foreground">{m.revised_on ? `New date ${m.revised_on} · ` : ""}{m.independently_verified ? "Independently verified" : "Reported by the developer"}</p></div>
        ))}
      </section>
    </div>
  );
}

/** Owner portal: approve managers and agents, expenses above their limits, statements and agreements. */
export function OwnerPortal({ data }: { data: any }) {
  const { run, pending } = useRun(); const [note, setNote] = useState<Record<string, string>>({});
  const name = (p: any) => [p?.first_name, p?.last_name].filter(Boolean).join(" ") || "Someone";
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">Owner portal</h1><p className="text-xs text-muted-foreground">See and control what your managers and agents do. Nobody can change ownership, your payout details or the legal status of your property.</p></div>
      {data.kpis && <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">{([["Occupancy", data.kpis.occupancyRate == null ? "–" : `${data.kpis.occupancyRate}%`], ["Collection rate", data.kpis.collectionRate == null ? "–" : `${data.kpis.collectionRate}%`], ["Net operating income", naira(data.kpis.noiKobo)], ["Units", String(data.kpis.units)]] as [string, string][]).map(([l, v]) => <div key={l} className="rounded-xl border bg-white p-3"><p className="text-sm font-semibold text-slate-800">{v}</p><p className="text-[11px] text-muted-foreground">{l}</p></div>)}</section>}
      {(data.agreements ?? []).filter((a: any) => a.side === "owner" && a.status === "proposed").map((a: any) => (
        <section key={a.id} className="rounded-2xl border border-amber-200 bg-white p-4">
          <h2 className="text-xs font-semibold text-slate-800">Management agreement from {name(a.manager)}</h2>
          <Row k="Fee" v={a.fee_type.startsWith("pct") ? `${a.fee_value}% (${a.fee_type === "pct_collected" ? "of rent collected" : "of rent due"})` : naira(a.fee_value)} /><Row k="Collects rent" v={a.rent_collection ? "Yes, through RentCreeb" : "No"} /><Row k="Spending limit" v={naira(a.spending_limit_kobo)} />
          {a.rent_collection && <p className="text-[10px] text-muted-foreground">Rent paid through RentCreeb is credited to you, minus this fee to your manager.</p>}
          <div className="mt-2 flex gap-2"><Button size="sm" disabled={pending} onClick={() => run(() => agreementAnswer(a.id, "accept"))}>Accept</Button><Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => agreementAnswer(a.id, "decline"))}>Decline</Button></div>
        </section>
      ))}
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-2 text-xs font-semibold text-slate-800">Managers and agents</h2>
        {!(data.authorizations ?? []).length && <p className="text-xs text-muted-foreground">No one is authorised on your properties. Authorise a manager from the RentCreeb app (property → Managers & agents).</p>}
        {(data.authorizations ?? []).map((a: any) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs last:border-0">
            <div><p className="font-medium text-slate-800">{name(a.grantee)} · {a.role}</p><p className="text-muted-foreground">{a.properties?.title} · {(a.permissions ?? []).join(", ")}{a.expires_on ? ` · until ${a.expires_on}` : ""}</p></div>
            <div className="flex gap-1.5"><Pill s={a.status} tone={a.status === "active" ? "ok" : "warn"} />
              {a.status === "pending" && <><Button size="sm" disabled={pending} onClick={() => run(() => authorizationAction(a.id, "approve"))}>Approve</Button><Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => authorizationAction(a.id, "decline"))}>Decline</Button></>}
              {a.status === "active" && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => authorizationAction(a.id, "revoke"))}>Revoke</Button>}</div>
          </div>
        ))}
      </section>
      {(data.pendingExpenses ?? []).length > 0 && <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-2 text-xs font-semibold text-slate-800">Expenses waiting for you</h2>
        {data.pendingExpenses.map((e: any) => (
          <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs last:border-0">
            <div><p className="font-medium text-slate-800">{naira(e.amount_kobo)} · {e.category}</p><p className="text-muted-foreground">{e.properties?.title} · by {name(e.recorder)}{e.description ? ` · ${e.description}` : ""}</p></div>
            <div className="flex gap-1.5"><Button size="sm" disabled={pending} onClick={() => run(() => expenseDecision(e.id, "approve"))}>Approve</Button><Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => expenseDecision(e.id, "reject"))}>Reject</Button></div>
          </div>
        ))}
      </section>}
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-2 text-xs font-semibold text-slate-800">Statements</h2>
        {!(data.statements ?? []).length && <p className="text-xs text-muted-foreground">Your manager’s monthly statements appear here.</p>}
        {(data.statements ?? []).map((st: any) => (
          <div key={st.id} className="flex flex-col gap-1 border-b py-2 text-xs last:border-0">
            <div className="flex justify-between"><span className="font-medium text-slate-800">{st.period} · net payable {naira(st.totals?.netPayableKobo)}</span><Pill s={st.status} tone={st.status === "acknowledged" ? "ok" : st.status === "disputed" ? "bad" : undefined} /></div>
            <p className="text-muted-foreground">Collected {naira(st.totals?.rentCollectedKobo)} · outstanding {naira(st.totals?.outstandingKobo)} · fee {naira(st.totals?.managementFeeKobo)}</p>
            {st.status === "sent" && <div className="flex gap-2"><Button size="sm" disabled={pending} onClick={() => run(() => statementAnswer(st.id, "acknowledge"))}>Acknowledge</Button>
              <input className="h-8 flex-1 rounded-lg border px-2 text-xs" placeholder="What’s wrong?" value={note[st.id] ?? ""} onChange={(e) => setNote({ ...note, [st.id]: e.target.value })} />
              <Button size="sm" variant="ghost" disabled={pending || (note[st.id] ?? "").trim().length < 3} onClick={() => run(() => statementAnswer(st.id, "dispute", note[st.id]))}>Dispute</Button></div>}
          </div>
        ))}
      </section>
      {(data.activity ?? []).length > 0 && <section className="rounded-2xl border bg-white p-4"><h2 className="mb-2 text-xs font-semibold text-slate-800">Recent activity by others</h2>
        {data.activity.slice(0, 20).map((l: any, i: number) => <Row key={i} k={String(l.action).replace(/[._]/g, " ")} v={`${name(l.actor)} · ${new Date(l.created_at).toLocaleDateString("en-NG")}`} />)}</section>}
    </div>
  );
}
