"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { answerOffer, appealCase, applicationDocumentUrl, applyToProperty, caseMessage, decideApplication, openCase, requestInfo, submitApplication, withdrawApplication } from "@/actions/tenant";

const naira = (k: number) => `₦${Math.round(Number(k ?? 0) / 100).toLocaleString("en-NG")}`;
const input = "h-9 w-full rounded-lg border px-3 text-xs outline-none focus:border-primary";
const area = "min-h-20 w-full rounded-lg border p-3 text-xs outline-none focus:border-primary";
export const APP_STATUS: Record<string, [string, string]> = {
  draft: ["Draft", "bg-slate-100 text-slate-600"], submitted: ["Submitted", "bg-primary/10 text-primary"], under_review: ["Under review", "bg-primary/10 text-primary"],
  info_requested: ["More information needed", "bg-amber-50 text-amber-700"], approved: ["Approved: answer the offer", "bg-emerald-50 text-emerald-700"], rejected: ["Not successful", "bg-red-50 text-red-700"],
  withdrawn: ["Withdrawn", "bg-slate-100 text-slate-600"], expired: ["Expired", "bg-slate-100 text-slate-600"], offer_accepted: ["Offer accepted", "bg-emerald-50 text-emerald-700"], offer_declined: ["Offer declined", "bg-slate-100 text-slate-600"],
};
export function AppPill({ status }: { status: string }) { const [l, c] = APP_STATUS[status] ?? [status, "bg-slate-100 text-slate-600"]; return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", c)}>{l}</span>; }
const Row = ({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) => <div className="flex justify-between gap-3 py-1 text-xs"><span className="text-muted-foreground">{k}</span><span className={cn("text-right text-slate-800", strong && "font-semibold")}>{v}</span></div>;
const DOCS: Record<string, string> = { id: "ID document", employment_letter: "Employment letter", proof_of_income: "Proof of income", bank_statement: "Bank statement", reference: "Reference letter", guarantor: "Guarantor form", other: "Other" };
function useRun() {
  const { setAlert } = useAlert(); const router = useRouter(); const [pending, start] = useTransition();
  const run = (fn: () => Promise<any>, after?: (r: any) => void) => start(async () => { const r = await fn(); if (!r.success) { setAlert(r.message, "error"); return; } if (r.message) setAlert(r.message, "success"); after?.(r); router.refresh(); });
  return { run, pending, router };
}

/** The compare tray lives in this browser (localStorage); components re-read it when it changes. */
const subscribeCompare = (cb: () => void) => { window.addEventListener("storage", cb); window.addEventListener("rc-compare", cb); return () => { window.removeEventListener("storage", cb); window.removeEventListener("rc-compare", cb); }; };

/** Itemised move-in cost on a rental listing (spec §4B). */
export function MoveInCost({ data, propertyId }: { data: any; propertyId: string }) {
  const inCompare = useSyncExternalStore(subscribeCompare, () => (localStorage.getItem("rc_compare") ?? "").split(",").includes(propertyId), () => false);
  const toggle = () => {
    const ids = (localStorage.getItem("rc_compare") ?? "").split(",").filter(Boolean);
    const next = ids.includes(propertyId) ? ids.filter((x) => x !== propertyId) : [...ids, propertyId].slice(-4);
    localStorage.setItem("rc_compare", next.join(",")); window.dispatchEvent(new Event("rc-compare"));
  };
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-white p-4">
      <p className="text-xs font-semibold text-slate-800">Total to move in</p>
      {data.lines.map((l: any) => <Row key={l.key} k={`${l.label}${l.refundable ? " (refundable)" : ""}`} v={l.amountKobo == null ? <span className="text-amber-700">Not stated</span> : naira(l.amountKobo)} />)}
      <div className="border-t pt-1"><Row k="Total" v={naira(data.totalKobo)} strong /></div>
      <p className="text-[10px] text-muted-foreground">{data.note}</p>
      <div className="flex gap-2">
        <Link href={`/dashboard/engagement/applications/new?property=${propertyId}`} className="flex h-9 flex-1 items-center justify-center rounded-lg bg-primary text-xs font-medium text-white hover:bg-primary/90">Apply to rent</Link>
        <button type="button" onClick={toggle} className={cn("h-9 rounded-lg border px-3 text-xs font-medium", inCompare ? "border-primary text-primary" : "text-slate-700")}>{inCompare ? "In compare ✓" : "Compare"}</button>
        {inCompare && <Link href="/compare" className="flex h-9 items-center rounded-lg px-2 text-xs text-primary">View</Link>}
      </div>
    </div>
  );
}

/** Reads the compare tray from this browser and loads the page with the ids. */
export function CompareFromStorage({ hasIds }: { hasIds: boolean }) {
  const router = useRouter();
  useEffect(() => { if (!hasIds) { const ids = localStorage.getItem("rc_compare"); if (ids) router.replace(`/compare?ids=${ids}`); } }, [hasIds, router]);
  return null;
}
export function ClearCompare() {
  const router = useRouter();
  return <button type="button" className="text-xs text-red-600" onClick={() => { localStorage.removeItem("rc_compare"); router.replace("/compare"); }}>Clear</button>;
}

/** Apply to rent (consent required; only ticked documents are shared). */
export function ApplyForm({ property, documents, consentText }: { property: any; documents: any[]; consentText: string }) {
  const { run, pending, router } = useRun();
  const [f, setF] = useState({ moveInDate: "", duration: "12", household: "", message: "" }); const [pick, setPick] = useState<string[]>([]); const [consent, setConsent] = useState(false);
  const send = (submit: boolean) => run(() => applyToProperty({ propertyId: property.id, moveInDate: f.moveInDate || undefined, durationMonths: Number(f.duration) || undefined, householdSize: Number(f.household) || undefined,
    message: f.message || undefined, documentIds: pick, consent, submit }), (r) => router.push(`/dashboard/engagement/applications/${r.data.id}`));
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div><Link href="/dashboard/engagement/applications" className="text-[11px] text-primary">← Applications</Link><h1 className="text-sm font-semibold text-slate-800">Apply to rent: {property.title}</h1></div>
      <label className="text-xs text-slate-700">Move-in date<input type="date" className={input} value={f.moveInDate} onChange={(e) => setF({ ...f, moveInDate: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-slate-700">How long (months)<input className={input} inputMode="numeric" value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="text-xs text-slate-700">People living there<input className={input} inputMode="numeric" value={f.household} onChange={(e) => setF({ ...f, household: e.target.value.replace(/\D/g, "") })} /></label>
      </div>
      <label className="text-xs text-slate-700">Message to the owner (optional)<textarea className={area} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
      <div className="rounded-xl border bg-white p-3">
        <p className="text-xs font-semibold text-slate-800">Documents to share</p>
        <p className="mb-2 text-[11px] text-muted-foreground">Only the ones you tick go to this owner. Every view is logged. Upload documents in the RentCreeb app (Profile → My Documents).</p>
        {!documents.length && <p className="text-[11px] text-muted-foreground">No documents yet.</p>}
        <div className="flex flex-wrap gap-1.5">{documents.map((d) => <button key={d.id} type="button" onClick={() => setPick((p) => (p.includes(d.id) ? p.filter((x) => x !== d.id) : [...p, d.id]))}
          className={cn("rounded-full border px-2.5 py-1 text-[11px]", pick.includes(d.id) ? "border-primary bg-primary/10 text-primary" : "text-slate-600")}>{d.title}</button>)}</div>
      </div>
      <label className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-[11px] text-slate-700"><input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{consentText || "I agree to share the details and documents I chose with the owner, only to decide on this application. My income is never shared."}</label>
      <div className="flex gap-2"><Button size="sm" disabled={pending || !consent} onClick={() => send(true)}>Send application</Button><Button size="sm" variant="ghost" disabled={pending} onClick={() => send(false)}>Save as draft</Button></div>
    </div>
  );
}

/** One application, for the tenant or the owner. */
export function ApplicationView({ data }: { data: any }) {
  const { run, pending } = useRun(); const { setAlert } = useAlert();
  const a = data.application; const role = data.role; const snap = a.snapshot ?? {}; const offer = a.offer_terms;
  const [mode, setMode] = useState<null | "info" | "reject" | "approve">(null); const [text, setText] = useState(""); const [req, setReq] = useState<string[]>([]); const [consent, setConsent] = useState(false);
  const [o, setO] = useState({ rent: String(Math.round(Number(a.properties?.price_kobo ?? 0) / 100)), frequency: "yearly", start: a.move_in_date ?? "", months: "12", deposit: "", service: "", agency: "", legal: "", conditions: "" });
  const k = (v: string) => Math.round((Number(v) || 0) * 100);
  const openDoc = async (docId: string) => { const r = await applicationDocumentUrl(a.id, docId); if (r.success) window.open(r.data.url, "_blank", "noopener"); else setAlert(r.message, "error"); };
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><Link href={role === "owner" ? "/dashboard/tools/applications" : "/dashboard/engagement/applications"} className="text-[11px] text-primary">← Applications</Link><h1 className="text-sm font-semibold text-slate-800">{a.properties?.title}</h1></div>
        <AppPill status={a.status} />
      </div>
      <section className="rounded-2xl border bg-white p-4">
        {role === "owner" && (<>
          <Row k="Applicant" v={snap.name} strong /><Row k="Identity" v={snap.identityVerified ? "Verified (NIN)" : "Not verified"} />
          {snap.record && <Row k="Rental record" v={`${snap.record.level} · ${snap.record.rental?.onTimePayments ?? 0} on-time, ${snap.record.rental?.latePayments ?? 0} late`} />}
          <Row k="Occupation" v={[snap.occupation, snap.employer].filter(Boolean).join(" at ") || "—"} /><Row k="Household" v={snap.householdSize ?? "—"} />
          <p className="mt-1 text-[10px] text-muted-foreground">Identity shows who they are; the rental record shows how renting has gone. RentCreeb doesn’t score or rank applicants: the decision is yours.</p>
        </>)}
        <Row k="Move in" v={a.move_in_date ?? "—"} /><Row k="Length" v={a.duration_months ? `${a.duration_months} months` : "—"} />
        {a.message && <p className="mt-1 text-xs text-slate-700">“{a.message}”</p>}
      </section>
      {a.status === "info_requested" && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">The owner asked: {a.info_request}{a.requested_docs?.length ? ` (documents: ${a.requested_docs.map((x: string) => DOCS[x] ?? x).join(", ")})` : ""}</p>}
      {a.decision_note && <p className="rounded-xl border bg-white p-3 text-xs text-slate-700"><b>Owner’s note:</b> {a.decision_note}</p>}
      {offer && (
        <section className="rounded-2xl border bg-white p-4">
          <h2 className="mb-1 text-xs font-semibold text-slate-800">Offered terms</h2>
          <Row k="Rent" v={`${naira(offer.rentKobo)} ${offer.frequency}`} strong /><Row k="Starts" v={offer.startDate} /><Row k="Length" v={`${offer.durationMonths} months`} />
          {offer.depositKobo ? <Row k="Caution deposit" v={naira(offer.depositKobo)} /> : null}{offer.serviceChargeKobo ? <Row k="Service charge" v={naira(offer.serviceChargeKobo)} /> : null}
          {offer.agencyFeeKobo ? <Row k="Agency fee" v={naira(offer.agencyFeeKobo)} /> : null}{offer.legalFeeKobo ? <Row k="Legal fee" v={naira(offer.legalFeeKobo)} /> : null}
          <Row k="Total to move in" v={naira(Number(offer.rentKobo) + Number(offer.depositKobo ?? 0) + Number(offer.serviceChargeKobo ?? 0) + Number(offer.agencyFeeKobo ?? 0) + Number(offer.legalFeeKobo ?? 0))} strong />
          {role === "tenant" && a.status === "approved" && <div className="mt-3 flex gap-2"><Button size="sm" disabled={pending} onClick={() => run(() => answerOffer(a.id, "accept"))}>Accept offer</Button><Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => answerOffer(a.id, "decline"))}>Decline</Button></div>}
        </section>
      )}
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-1 text-xs font-semibold text-slate-800">Shared documents</h2>
        {!(data.documents ?? []).length ? <p className="text-xs text-muted-foreground">None shared.</p> : data.documents.map((d: any) => (
          <button key={d.id} className="flex w-full justify-between py-1 text-left text-xs text-primary hover:underline" onClick={() => openDoc(d.id)}><span>{d.title}</span><span className="text-muted-foreground">{DOCS[d.category] ?? d.category}</span></button>
        ))}
        {role === "owner" && <p className="mt-1 text-[10px] text-muted-foreground">Opening a document is logged; the applicant can see it.</p>}
      </section>
      {role === "tenant" && ["draft", "info_requested"].includes(a.status) && (
        <div className="flex flex-col gap-2 rounded-2xl border bg-white p-4">
          <label className="flex items-start gap-2 text-[11px] text-slate-700"><input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{data.consentText}</label>
          <Button size="sm" disabled={pending || !consent} onClick={() => run(() => submitApplication(a.id, consent))}>{a.status === "draft" ? "Send application" : "Send the update"}</Button>
        </div>
      )}
      {role === "tenant" && ["draft", "submitted", "under_review", "info_requested", "approved"].includes(a.status) && <Button size="sm" variant="ghost" className="w-fit" disabled={pending} onClick={() => run(() => withdrawApplication(a.id))}>Withdraw application</Button>}
      {role === "owner" && ["submitted", "under_review", "info_requested"].includes(a.status) && (
        <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4">
          <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => setMode("approve")}>Approve and make an offer</Button><Button size="sm" variant="outline" onClick={() => setMode("info")}>Ask for more</Button><Button size="sm" variant="ghost" onClick={() => setMode("reject")}>Decline</Button></div>
          {mode === "info" && <div className="flex flex-col gap-2"><textarea className={area} placeholder="What do you need?" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex flex-wrap gap-1.5">{Object.entries(DOCS).map(([kk, l]) => <button key={kk} type="button" onClick={() => setReq((p) => (p.includes(kk) ? p.filter((x) => x !== kk) : [...p, kk]))} className={cn("rounded-full border px-2.5 py-1 text-[11px]", req.includes(kk) ? "border-primary bg-primary/10 text-primary" : "text-slate-600")}>{l}</button>)}</div>
            <Button size="sm" disabled={pending || text.trim().length < 5} onClick={() => run(() => requestInfo(a.id, text.trim(), req), () => setMode(null))}>Send request</Button></div>}
          {mode === "reject" && <div className="flex flex-col gap-2"><textarea className={area} placeholder="Reason (the applicant sees this)" value={text} onChange={(e) => setText(e.target.value)} />
            <Button size="sm" variant="destructive" disabled={pending || text.trim().length < 3} onClick={() => run(() => decideApplication(a.id, { decision: "reject", note: text.trim() }), () => setMode(null))}>Decline</Button></div>}
          {mode === "approve" && <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-700">Rent (₦)<input className={input} value={o.rent} onChange={(e) => setO({ ...o, rent: e.target.value.replace(/\D/g, "") })} /></label>
            <label className="text-[11px] text-slate-700">Paid<select className={input} value={o.frequency} onChange={(e) => setO({ ...o, frequency: e.target.value })}><option value="yearly">Yearly</option><option value="quarterly">Quarterly</option><option value="monthly">Monthly</option></select></label>
            <label className="text-[11px] text-slate-700">Start date<input type="date" className={input} value={o.start} onChange={(e) => setO({ ...o, start: e.target.value })} /></label>
            <label className="text-[11px] text-slate-700">Months<input className={input} value={o.months} onChange={(e) => setO({ ...o, months: e.target.value.replace(/\D/g, "") })} /></label>
            {([["deposit", "Caution deposit (₦)"], ["service", "Service charge (₦)"], ["agency", "Agency fee (₦)"], ["legal", "Legal fee (₦)"]] as const).map(([kk, l]) => <label key={kk} className="text-[11px] text-slate-700">{l}<input className={input} value={o[kk]} onChange={(e) => setO({ ...o, [kk]: e.target.value.replace(/\D/g, "") })} /></label>)}
            <label className="col-span-2 text-[11px] text-slate-700">Conditions (optional)<textarea className={area} value={o.conditions} onChange={(e) => setO({ ...o, conditions: e.target.value })} /></label>
            <Button size="sm" className="col-span-2" disabled={pending || !Number(o.rent) || !o.start} onClick={() => run(() => decideApplication(a.id, { decision: "approve", offer: { rentKobo: k(o.rent), frequency: o.frequency, startDate: o.start, durationMonths: Number(o.months) || 12,
              depositKobo: k(o.deposit), serviceChargeKobo: k(o.service), agencyFeeKobo: k(o.agency), legalFeeKobo: k(o.legal), conditions: o.conditions || undefined } }), () => setMode(null))}>Approve and send offer</Button>
          </div>}
        </div>
      )}
      <section className="rounded-2xl border bg-white p-4"><h2 className="mb-1 text-xs font-semibold text-slate-800">History</h2>
        {(data.events ?? []).map((e: any) => <Row key={e.id} k={`${new Date(e.created_at).toLocaleDateString("en-NG")} · ${String(e.kind).replace(/_/g, " ")}`} v={e.body ?? ""} />)}</section>
    </div>
  );
}

export const CASE_CATS: [string, string][] = [["landlord_misconduct", "Landlord misconduct"], ["agent_misconduct", "Agent misconduct"], ["artisan_misconduct", "Artisan misconduct"], ["payment", "Payment problem"], ["refund", "Refund"],
  ["incorrect_listing", "Incorrect listing"], ["misrepresentation", "Misrepresentation"], ["access", "Property access"], ["maintenance_negligence", "Repairs ignored"], ["harassment", "Harassment"], ["fraud", "Fraud or impersonation"],
  ["privacy", "Privacy"], ["utility", "Utility payment"], ["inspection", "Inspection"], ["deposit", "Deposit"], ["other", "Something else"]];
export function CaseForm() {
  const { run, pending, router } = useRun();
  const [f, setF] = useState({ category: "", title: "", description: "", urgent: false });
  return (
    <div className="flex flex-col gap-2 rounded-2xl border bg-white p-4">
      <h2 className="text-xs font-semibold text-slate-800">Report a problem</h2>
      <select className={input} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">What’s it about?</option>{CASE_CATS.map(([kk, l]) => <option key={kk} value={kk}>{l}</option>)}</select>
      <input className={input} placeholder="Short title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <textarea className={area} placeholder="What happened? Include dates, names and amounts." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <label className="flex items-center gap-2 text-[11px] text-slate-700"><input type="checkbox" checked={f.urgent} onChange={(e) => setF({ ...f, urgent: e.target.checked })} />Urgent (safety, fraud in progress, locked out)</label>
      <Button size="sm" className="w-fit" disabled={pending || !f.category || f.title.trim().length < 4 || f.description.trim().length < 10}
        onClick={() => run(() => openCase({ category: f.category, title: f.title.trim(), description: f.description.trim(), urgent: f.urgent }), (r) => router.push(`/dashboard/engagement/complaints/${r.data.id}`))}>Send to RentCreeb</Button>
      <p className="text-[10px] text-muted-foreground">To add photos or screenshots, use the RentCreeb app. In danger? Call 112 (or 767 in Lagos) first.</p>
    </div>
  );
}
export function CaseActions({ c }: { c: any }) {
  const { run, pending } = useRun(); const [text, setText] = useState(""); const [appeal, setAppeal] = useState(false);
  if (c.status === "closed") return null;
  return (
    <div className="flex flex-col gap-2 rounded-2xl border bg-white p-4">
      <textarea className={area} placeholder={appeal ? "Why should we look again?" : "Add information"} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex gap-2">
        {!appeal && <Button size="sm" disabled={pending || text.trim().length < 2} onClick={() => run(() => caseMessage(c.id, text.trim()), () => setText(""))}>Send</Button>}
        {c.status === "resolved" && (appeal ? <Button size="sm" disabled={pending || text.trim().length < 10} onClick={() => run(() => appealCase(c.id, text.trim()), () => setText(""))}>Send appeal</Button>
          : <Button size="sm" variant="ghost" onClick={() => setAppeal(true)}>Appeal the outcome</Button>)}
      </div>
    </div>
  );
}
