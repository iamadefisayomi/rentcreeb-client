"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { acceptQuote, cancelJob, confirmCompletion, counterQuote, decideEstimate, decideReschedule, decideVariation, openDispute, openToAll, postJob, reviewJob, type Category } from "@/actions/artisans";

const naira = (k: number) => `₦${Math.round(Number(k) / 100).toLocaleString("en-NG")}`;
const input = "h-9 w-full rounded-lg border px-3 text-xs outline-none focus:border-primary";

/** Post a job (anyone signed in). With artisanId it goes to that artisan only. */
export function PostJobForm({ categories, preset }: { categories: Category[]; preset: { artisanId?: string; artisanName?: string; serviceId?: string; serviceCode?: string } }) {
  const { setAlert } = useAlert(); const router = useRouter(); const [pending, start] = useTransition();
  const [main, setMain] = useState(preset.serviceCode?.split(".")[0] ?? ""); const [code, setCode] = useState(preset.serviceCode ?? "");
  const cat = categories.find((c) => c.code === main); const sub = cat?.services?.find((s) => s.code === code);
  const submit = (fd: FormData) => start(async () => {
    const n = (k: string) => (fd.get(k) ? Math.round(Number(String(fd.get(k)).replace(/\D/g, "")) * 100) : undefined);
    const r = await postJob({
      title: String(fd.get("title") || `${sub?.name ?? cat?.name ?? "Repair"} needed`), category: cat?.name ?? "Other", serviceCode: code || main || undefined, description: String(fd.get("description") ?? ""),
      area: String(fd.get("area") ?? ""), lga: fd.get("lga") || undefined, state: fd.get("state") || undefined, address: fd.get("address") || undefined, urgency: fd.get("urgent") ? "urgent" : "standard",
      budgetMinKobo: n("min"), budgetMaxKobo: n("max"), requestedDate: fd.get("date") || undefined, inspectionRequired: !!fd.get("inspection"), materialsRequired: !!fd.get("materials"),
      artisanId: preset.artisanId, serviceId: preset.serviceId,
    });
    if (!r.success) { setAlert(r.message, "error"); return; }
    setAlert(r.data.invited ? `Sent to ${preset.artisanName ?? "the artisan"}` : "Posted. Matching artisans have been told.", "success");
    router.push(`/dashboard/engagement/jobs/${r.data.id}`);
  });
  return (
    <form action={submit} className="flex w-full max-w-2xl flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">{preset.artisanId ? `Request ${preset.artisanName ?? "artisan"}` : "Post a job"}</h1>
        <p className="text-xs text-muted-foreground">Artisans see the area only; your exact address is shared with the artisan you hire. You pay into a protected payment and confirm the work before the artisan is paid.</p></div>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">What do you need done?<textarea name="description" required minLength={10} rows={4} className="rounded-lg border p-3 text-xs outline-none focus:border-primary" placeholder="e.g. Water is leaking under the kitchen sink" /></label>
      <div className="flex flex-col gap-2"><p className="text-xs font-medium text-slate-700">Service</p>
        <div className="flex flex-wrap gap-1.5">{categories.map((c) => <button type="button" key={c.code} onClick={() => { setMain(c.code); setCode(c.code); }} className={cn("rounded-full border px-3 py-1 text-[11px]", main === c.code ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}>{c.name}</button>)}</div>
        {cat?.services?.length ? <div className="flex flex-wrap gap-1.5">{cat.services.map((c) => <button type="button" key={c.code} onClick={() => setCode(c.code)} className={cn("rounded-full border px-3 py-1 text-[11px]", code === c.code ? "border-slate-800 bg-slate-800 text-white" : "bg-white text-slate-600")}>{c.name}</button>)}</div> : null}
        {(sub?.high_risk || (cat?.high_risk && code === main)) && <p className="text-[11px] text-amber-700">Safety-critical work: only artisans RentCreeb has professionally verified for it can quote.</p>}
      </div>
      <input name="title" placeholder="Short title (optional)" className={input} />
      <div className="grid gap-2 md:grid-cols-3"><input name="area" required minLength={2} placeholder="Area, e.g. Yaba" className={input} /><input name="lga" placeholder="LGA (optional)" className={input} /><input name="state" defaultValue="Lagos" className={input} /></div>
      <input name="address" placeholder="Full address (private until you hire)" className={input} />
      <div className="grid gap-2 md:grid-cols-3"><input name="min" inputMode="numeric" placeholder="Budget from ₦ (optional)" className={input} /><input name="max" inputMode="numeric" placeholder="Budget to ₦ (optional)" className={input} /><input name="date" type="date" className={input} /></div>
      <div className="flex flex-wrap gap-4 text-xs text-slate-700">
        <label className="flex items-center gap-2"><input type="checkbox" name="urgent" />Urgent</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="inspection" />Inspection before final quote</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="materials" />Artisan brings materials</label>
      </div>
      <Button type="submit" className="h-10 text-xs" loading={pending} disabled={!main}>{preset.artisanId ? "Send request" : "Post job"}</Button>
    </form>
  );
}

const STATUS: Record<string, [string, string]> = {
  open: ["Getting quotes", "bg-primary/10 text-primary"], assigned: ["Artisan hired", "bg-emerald-50 text-emerald-700"], diagnosing: ["Inspecting", "bg-primary/10 text-primary"],
  awaiting_approval: ["Estimate to approve", "bg-amber-50 text-amber-700"], approved: ["Approved", "bg-emerald-50 text-emerald-700"], in_progress: ["In progress", "bg-primary/10 text-primary"],
  awaiting_confirmation: ["Confirm the work", "bg-amber-50 text-amber-700"], completed: ["Completed", "bg-emerald-50 text-emerald-700"], cancelled: ["Cancelled", "bg-slate-100 text-slate-600"],
};
export function StatusPill({ status }: { status: string }) { const [l, c] = STATUS[status] ?? [status, "bg-slate-100 text-slate-600"]; return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", c)}>{l}</span>; }

/** One job for the customer: quotes (accept, counter), extra work, new times, progress, completion, dispute, review. */
export function JobView({ data, me, paid }: { data: { detail: any; quotes: any[]; variations: any[]; updates: any[]; reschedules: any[] }; me: string; paid: boolean }) {
  const { setAlert } = useAlert(); const router = useRouter(); const [pending, start] = useTransition();
  const j = data.detail.job; const v = data.detail.viewer ?? {}; const report = data.detail.report;
  const [counter, setCounter] = useState<string | null>(null); const [amount, setAmount] = useState(""); const [dispute, setDispute] = useState(false); const [stars, setStars] = useState(0);
  const run = (fn: () => Promise<any>) => start(async () => { const r = await fn(); if (!r.success) { setAlert(r.message, "error"); return; } if (r.data?.payUrl) { window.location.href = r.data.payUrl; return; } if (r.message) setAlert(r.message, "success"); router.refresh(); });
  const resched = data.reschedules.find((r) => r.status === "pending" && r.requested_by !== me);
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><Link href="/dashboard/engagement/jobs" className="text-[11px] text-primary">← My jobs</Link><h1 className="text-sm font-semibold text-slate-800">{j.title}</h1>
          <p className="text-xs text-muted-foreground">{[j.category, j.property?.area ?? j.area].filter(Boolean).join(" · ")}</p></div>
        <StatusPill status={j.status} />
      </div>
      {paid && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Payment received. It’s held safely and the job updates as soon as Paystack confirms (usually seconds).</p>}
      <p className="rounded-xl border bg-white p-3 text-xs text-slate-700">{j.description}</p>

      {j.status === "open" && j.invited_artisan_id && v.isPayer && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/5 p-3 text-xs"><span>Sent to one artisan. If they don’t reply, open it to everyone.</span><Button variant="outline" className="h-8 text-[11px]" disabled={pending} onClick={() => run(() => openToAll(j.id))}>Open to all</Button></div>}

      {j.status === "open" && v.isPayer && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold text-slate-800">Quotes ({data.quotes.length})</h2>
          {!data.quotes.length && <p className="rounded-xl border border-dashed bg-white p-6 text-center text-xs text-muted-foreground">Matched artisans have been told. Quotes appear here.</p>}
          {data.quotes.map((q) => (
            <div key={q.id} className="flex flex-col gap-2 rounded-xl border bg-white p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/artisans/${q.artisan_id}`} className="font-semibold text-slate-800 hover:text-primary">{q.artisan?.artisan_profiles?.business_name || [q.artisan?.first_name, q.artisan?.last_name].filter(Boolean).join(" ")}</Link>
                <span className="text-base font-bold text-slate-800">{naira(q.amount_kobo)}</span>
              </div>
              {(q.breakdown ?? []).map((b: any, i: number) => <div key={i} className="flex justify-between text-muted-foreground"><span>{b.item} <span className="text-[10px]">({b.kind})</span></span><span>{b.kind === "discount" ? "−" : ""}{naira(b.amountKobo)}</span></div>)}
              {q.scope && <p className="text-slate-700">Scope: {q.scope}</p>}
              <p className="text-[11px] text-muted-foreground">{[q.warranty_days ? `${q.warranty_days}-day workmanship warranty` : "No warranty offered", q.valid_until ? `valid until ${new Date(q.valid_until).toLocaleDateString("en-NG")}` : null].filter(Boolean).join(" · ")}</p>
              {q.counter_status === "pending" && <p className="text-amber-700">You offered {naira(q.counter_amount_kobo)}. Waiting for the artisan.</p>}
              {counter === q.id ? (
                <div className="flex flex-wrap gap-2"><input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder="Your offer ₦" className={cn(input, "w-40")} />
                  <Button className="h-9 text-[11px]" disabled={!Number(amount) || pending} onClick={() => { setCounter(null); run(() => counterQuote(j.id, q.id, Number(amount) * 100)); }}>Send offer</Button></div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button className="h-9 text-[11px]" disabled={pending || q.counter_status === "pending"} onClick={() => run(() => acceptQuote(j.id, q.id))}>Accept & pay securely</Button>
                  {q.counter_status !== "pending" && <Button variant="outline" className="h-9 text-[11px]" onClick={() => { setCounter(q.id); setAmount(""); }}>Counter-offer</Button>}
                </div>
              )}
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground">Your money is held by RentCreeb and released to the artisan only after you confirm the work.</p>
        </section>
      )}

      {j.status === "awaiting_approval" && report && v.isApprover && (
        <section className="flex flex-col gap-2 rounded-xl border bg-white p-4 text-xs"><h2 className="font-semibold text-slate-800">Estimate after inspection: {naira(report.total_kobo)}</h2><p>{report.diagnosis}</p>
          <div className="flex gap-2"><Button className="h-9 text-[11px]" disabled={pending} onClick={() => run(() => decideEstimate(j.id, "approve"))}>Approve</Button><Button variant="outline" className="h-9 text-[11px]" disabled={pending} onClick={() => run(() => decideEstimate(j.id, "reject"))}>Ask for changes</Button></div></section>
      )}
      {resched && <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs"><span>The artisan asked to move the visit to <b>{new Date(resched.proposed_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</b>{resched.reason ? ` (“${resched.reason}”)` : ""}.</span>
        <span className="flex gap-2"><Button className="h-8 text-[11px]" disabled={pending} onClick={() => run(() => decideReschedule(j.id, resched.id, "accept"))}>Accept</Button><Button variant="outline" className="h-8 text-[11px]" disabled={pending} onClick={() => run(() => decideReschedule(j.id, resched.id, "decline"))}>Decline</Button></span></section>}
      {j.scheduled_at && <p className="text-xs text-slate-700">Visit: <b>{new Date(j.scheduled_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</b>{j.checked_in_at ? " · the artisan checked in" : ""}{j.paused_at ? ` · paused: ${j.pause_reason ?? ""}` : ""}</p>}

      {data.variations.length > 0 && (
        <section className="flex flex-col gap-2"><h2 className="text-xs font-semibold text-slate-800">Extra work</h2>
          {data.variations.map((x) => (
            <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs">
              <div><p className="font-semibold text-slate-800">{x.description}: {naira(x.amount_kobo)}</p><p className="text-muted-foreground">{x.reason}</p></div>
              {v.isPayer && ["pending", "awaiting_payment"].includes(x.status) ? <span className="flex gap-2"><Button className="h-8 text-[11px]" disabled={pending} onClick={() => run(() => decideVariation(j.id, x.id, "approve"))}>{x.status === "awaiting_payment" ? "Pay now" : "Approve & pay"}</Button>
                {x.status === "pending" && <Button variant="outline" className="h-8 text-[11px]" disabled={pending} onClick={() => run(() => decideVariation(j.id, x.id, "reject"))}>Decline</Button>}</span> : <span className="text-muted-foreground">{x.status.replace("_", " ")}</span>}
            </div>))}
          <p className="text-[10px] text-muted-foreground">Nothing extra is charged unless you approve and pay it.</p>
        </section>
      )}
      {data.updates.length > 0 && <section className="flex flex-col gap-1 rounded-xl border bg-white p-3 text-xs"><h2 className="font-semibold text-slate-800">Progress</h2>{data.updates.slice(0, 8).map((u) => <p key={u.id} className="text-slate-700"><span className="text-muted-foreground">{new Date(u.created_at).toLocaleDateString("en-NG")}:</span> {u.body}</p>)}</section>}

      {j.status === "awaiting_confirmation" && v.isApprover && <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs"><p>The artisan marked the work complete. Check it, then confirm to release their payment.</p>
        <div className="flex gap-2"><Button className="h-9 text-[11px]" disabled={pending} onClick={() => run(() => confirmCompletion(j.id))}>Confirm completion</Button><Button variant="outline" className="h-9 text-[11px]" onClick={() => setDispute(true)}>Report a problem</Button></div></div>}
      {j.status === "completed" && v.isApprover && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3 text-xs"><span>Rate the work:</span>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => setStars(n)} className={cn("text-lg", n <= stars ? "text-amber-400" : "text-slate-300")} aria-label={`${n} stars`}>★</button>)}
          <Button className="h-8 text-[11px]" disabled={!stars || pending} onClick={() => run(() => reviewJob(j.id, { rating: stars }))}>Submit</Button></div>
      )}
      {dispute && (
        <form action={(fd) => { setDispute(false); run(() => openDispute(j.id, String(fd.get("category")), String(fd.get("description")))); }} className="flex flex-col gap-2 rounded-xl border bg-white p-4 text-xs">
          <h2 className="font-semibold text-slate-800">Open a dispute</h2><p className="text-muted-foreground">The payment stays protected while RentCreeb reviews both sides.</p>
          <select name="category" className={input}>{[["poor_workmanship", "Poor workmanship"], ["incomplete_work", "Incomplete work"], ["property_damage", "Property damage"], ["unauthorised_charges", "Unauthorised charges"], ["no_show", "Didn’t show up"], ["delays", "Excessive delays"], ["conduct", "Unprofessional conduct"], ["safety", "Safety incident"], ["other", "Something else"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <textarea name="description" required minLength={10} rows={3} className="rounded-lg border p-2 outline-none focus:border-primary" placeholder="What happened?" />
          <Button type="submit" className="h-9 text-[11px]" loading={pending}>Open dispute</Button>
        </form>
      )}
      <div className="flex flex-wrap gap-2 text-xs">
        {j.artisan_id && !["completed", "cancelled"].includes(j.status) && !dispute && <Button variant="outline" className="h-8 text-[11px]" onClick={() => setDispute(true)}>Report a problem</Button>}
        {v.canCancel && <Button variant="ghost" className="h-8 text-[11px] text-red-600" disabled={pending} onClick={() => confirm("Cancel this job? Any protected payment is refunded.") && run(() => cancelJob(j.id))}>Cancel job</Button>}
      </div>
      <p className="text-[10px] text-muted-foreground">Invoices, warranties, chat and photos are in the RentCreeb app.</p>
    </div>
  );
}
