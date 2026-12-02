"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { agreeCommission, answerOffer, confirmDeal, disputeCommission, documentUrl, payCommission, reviewAgent } from "@/actions/deals";

const naira = (k: number) => `₦${Math.round(Number(k ?? 0) / 100).toLocaleString("en-NG")}`;
const input = "h-9 w-full rounded-lg border px-3 text-xs outline-none focus:border-primary";
const DEAL: Record<string, [string, string]> = {
  draft: ["Draft", "bg-slate-100 text-slate-600"], offer_submitted: ["Offer sent", "bg-primary/10 text-primary"], negotiation: ["Negotiating", "bg-primary/10 text-primary"],
  offer_accepted: ["Offer accepted", "bg-emerald-50 text-emerald-700"], documentation_pending: ["Paperwork", "bg-amber-50 text-amber-700"], payment_pending: ["Payment due", "bg-amber-50 text-amber-700"],
  payment_confirmed: ["Payment confirmed", "bg-emerald-50 text-emerald-700"], awaiting_completion: ["Completing", "bg-primary/10 text-primary"], completed: ["Completed", "bg-emerald-50 text-emerald-700"],
  cancelled: ["Cancelled", "bg-slate-100 text-slate-600"], disputed: ["Disputed", "bg-red-50 text-red-700"],
};
export function DealPill({ status }: { status: string }) {
  const [l, c] = DEAL[status] ?? [status.replace(/_/g, " "), "bg-slate-100 text-slate-600"];
  return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", c)}>{l}</span>;
}
const Row = ({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) => (
  <div className="flex justify-between gap-3 py-1 text-xs"><span className="text-muted-foreground">{k}</span><span className={cn("text-right text-slate-800", strong && "font-semibold")}>{v}</span></div>
);
function useRun() {
  const { setAlert } = useAlert(); const router = useRouter(); const [pending, start] = useTransition();
  const run = (fn: () => Promise<any>, after?: (r: any) => void) => start(async () => {
    const r = await fn();
    if (!r.success) { setAlert(r.message, "error"); return; }
    if (r.data?.payUrl) { window.location.href = r.data.payUrl; return; }
    if (r.message) setAlert(r.message, "success");
    after?.(r); router.refresh();
  });
  return { run, pending };
}

/** An offer the signed-in owner can accept, decline or counter (agents manage theirs in the app). */
export function OfferView({ data }: { data: any }) {
  const { run, pending } = useRun(); const router = useRouter();
  const o = data.offer; const role = data.role; const open = ["submitted", "countered"].includes(o.status);
  const [counter, setCounter] = useState(false); const [amt, setAmt] = useState(""); const [note, setNote] = useState("");
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div><Link href="/dashboard/engagement/deals" className="text-[11px] text-primary">← Offers and deals</Link><h1 className="text-sm font-semibold text-slate-800">Offer on {o.properties?.title ?? "your property"}</h1></div>
      <section className="rounded-2xl border bg-white p-4">
        <Row k="Offer" v={naira(o.amount_kobo)} strong /><Row k="Type" v={String(o.kind).replace(/_/g, " ")} />
        {o.customer_name && <Row k="Client" v={o.customer_name} />}{o.payment_terms && <Row k="Payment terms" v={o.payment_terms} />}{o.conditions && <Row k="Conditions" v={o.conditions} />}
        {o.expires_at && <Row k="Valid until" v={new Date(o.expires_at).toLocaleDateString("en-NG")} />}
        {o.status === "countered" && <Row k="Your counter-offer" v={naira(o.counter_amount_kobo)} strong />}
        <Row k="Status" v={o.status} />
      </section>
      {role === "owner" && open && (
        <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4">
          <p className="text-xs text-slate-700">Only you can accept. Accepting opens a deal and marks the property as under offer.</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={pending} onClick={() => run(() => answerOffer(o.id, "accept"), (r) => r.data?.dealId && router.push(`/dashboard/engagement/deals/${r.data.dealId}`))}>Accept offer</Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setCounter((x) => !x)}>Counter</Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => answerOffer(o.id, "reject"))}>Decline</Button>
          </div>
          {counter && (
            <div className="flex flex-col gap-2">
              <input className={input} inputMode="numeric" placeholder="Your amount (₦)" value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, ""))} />
              <input className={input} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
              <Button size="sm" disabled={pending || !Number(amt)} onClick={() => run(() => answerOffer(o.id, "counter", Number(amt) * 100, note || undefined), () => setCounter(false))}>Send counter-offer</Button>
            </div>
          )}
        </div>
      )}
      {data.transaction && <Link href={`/dashboard/engagement/deals/${data.transaction.id}`} className="w-fit rounded-lg border px-3 py-2 text-xs font-medium text-primary">Open the deal →</Link>}
      {(data.history ?? []).length > 0 && (
        <section className="rounded-2xl border bg-white p-4"><h2 className="mb-2 text-xs font-semibold text-slate-800">History</h2>
          {data.history.map((h: any) => <Row key={h.id} k={`${new Date(h.created_at).toLocaleDateString("en-NG")} · ${String(h.kind).replace(/_/g, " ")}`} v={h.amount_kobo ? naira(h.amount_kobo) : h.note ?? ""} />)}</section>
      )}
    </div>
  );
}

/** A deal for the customer or owner: progress, commission (agree, pay through RentCreeb, dispute), documents, confirm, review. */
export function DealView({ data, me, paid }: { data: any; me: string; paid: boolean }) {
  const { run, pending } = useRun();
  const t = data.deal; const role = data.role; const ag = data.commission;
  const [dispute, setDispute] = useState(false); const [reason, setReason] = useState("");
  const [rev, setRev] = useState<Record<string, number>>({}); const [comment, setComment] = useState("");
  const payer = ag && ag.payer_id === me;
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><Link href="/dashboard/engagement/deals" className="text-[11px] text-primary">← Offers and deals</Link><h1 className="text-sm font-semibold text-slate-800">{t.properties?.title ?? "Deal"}</h1></div>
        <DealPill status={t.status} />
      </div>
      {paid && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Payment received. RentCreeb holds the commission and releases it to the agent{ag?.commission_splits?.length > 1 ? "s" : ""} when the deal completes.</p>}
      <section className="rounded-2xl border bg-white p-4">
        <Row k="Agreed amount" v={naira(t.agreed_amount_kobo)} strong /><Row k="Type" v={String(t.kind).replace(/_/g, " ")} /><Row k="You are the" v={role} />
        {data.offer?.acceptance === "uploaded_proof" && <p className="mt-2 text-[11px] text-muted-foreground">The owner’s acceptance was uploaded by the agent{data.offer.proof_status === "reviewed" ? " and reviewed by RentCreeb" : " and has not been verified"}.</p>}
        {data.canConfirm && !["completed", "cancelled"].includes(t.status) && (
          <div className="mt-3"><Button size="sm" disabled={pending} onClick={() => run(() => confirmDeal(t.id))}>Confirm it’s done</Button>
            <p className="mt-1 text-[11px] text-muted-foreground">Confirm only when you have moved in, received the keys or the sale is complete. This lets the agent close the deal.</p></div>
        )}
      </section>

      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-2 text-xs font-semibold text-slate-800">Agent commission</h2>
        {!ag ? <p className="text-xs text-muted-foreground">The agent hasn’t set up a commission for this deal.</p> : (<>
          <Row k="Total" v={naira(ag.total_kobo)} strong /><Row k="Basis" v={`${String(ag.basis).replace(/_/g, " ")}${ag.rate_pct ? ` ${ag.rate_pct}%` : ""}`} />
          <Row k="Paid by" v={ag.payer} /><Row k="How" v={ag.settlement === "rentcreeb" ? "Through RentCreeb (held until completion)" : "Privately, outside RentCreeb"} /><Row k="Status" v={ag.status} />
          {(ag.commission_splits ?? []).map((s: any) => <Row key={s.id} k={`${s.beneficiary?.name ?? "Agent"} · ${String(s.role).replace(/_/g, " ")}`} v={`${s.pct}% · ${naira(s.amount_kobo)}`} />)}
          <div className="mt-3 flex flex-wrap gap-2">
            {payer && ag.status === "proposed" && <Button size="sm" disabled={pending} onClick={() => run(() => agreeCommission(t.id, ag.id))}>Agree to this commission</Button>}
            {payer && ag.status === "agreed" && ag.settlement === "rentcreeb" && <Button size="sm" disabled={pending} onClick={() => run(() => payCommission(t.id, ag.id))}>Pay {naira(ag.total_kobo)} securely</Button>}
            {!["settled", "cancelled", "disputed"].includes(ag.status) && <Button size="sm" variant="ghost" onClick={() => setDispute((x) => !x)}>Dispute</Button>}
          </div>
          {payer && ag.settlement === "rentcreeb" && ["proposed", "agreed"].includes(ag.status) && <p className="mt-2 text-[11px] text-muted-foreground">Your payment is held by RentCreeb and only released to the agent when the deal is completed. If the deal falls through, you can raise a dispute.</p>}
          {dispute && (
            <div className="mt-3 flex flex-col gap-2">
              <textarea className="min-h-20 w-full rounded-lg border p-3 text-xs outline-none focus:border-primary" placeholder="What’s wrong? (at least 10 characters)" value={reason} onChange={(e) => setReason(e.target.value)} />
              <Button size="sm" variant="destructive" disabled={pending || reason.trim().length < 10} onClick={() => run(() => disputeCommission(t.id, ag.id, reason.trim()), () => setDispute(false))}>Open dispute</Button>
            </div>
          )}
        </>)}
      </section>

      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-2 text-xs font-semibold text-slate-800">Documents</h2>
        {!(data.documents ?? []).length ? <p className="text-xs text-muted-foreground">No documents shared with you yet.</p> : data.documents.map((d: any) => (
          <button key={d.id} className="flex w-full justify-between py-1 text-left text-xs text-primary hover:underline" onClick={async () => { const r = await documentUrl(t.id, d.id); if (r.success) window.open(r.data.url, "_blank", "noopener"); }}>
            <span>{d.original_name ?? d.kind}</span><span className="text-muted-foreground">{String(d.kind).replace(/_/g, " ")}</span></button>
        ))}
        {data.legalNote && <p className="mt-2 text-[10px] text-muted-foreground">{data.legalNote}</p>}
      </section>

      {role === "customer" && t.status === "completed" && (
        <section className="flex flex-col gap-2 rounded-2xl border bg-white p-4">
          <h2 className="text-xs font-semibold text-slate-800">Rate your agent</h2>
          {[["rating", "Overall"], ["professionalism", "Professionalism"], ["communication", "Communication"], ["accuracy", "Property accuracy"], ["punctuality", "Punctuality"], ["transparency", "Fee transparency"], ["knowledge", "Knowledge"]].map(([k, l]) => (
            <div key={k} className="flex items-center justify-between text-xs"><span className="text-slate-700">{l}</span>
              <span className="flex">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${l} ${n}`} onClick={() => setRev({ ...rev, [k]: n })}><Star className={n <= (rev[k] ?? 0) ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-slate-300"} /></button>)}</span></div>
          ))}
          <textarea className="min-h-16 w-full rounded-lg border p-3 text-xs outline-none focus:border-primary" placeholder="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <Button size="sm" disabled={pending || !rev.rating} onClick={() => run(() => reviewAgent(t.id, { ...rev, comment: comment || undefined }))}>Submit review</Button>
        </section>
      )}
    </div>
  );
}
