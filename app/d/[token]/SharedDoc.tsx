"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { respondToQuote } from "@/actions/bizDocs";

const naira = (k: number) => `₦${(Number(k || 0) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d?: string | null) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" }) : "—");
const STATUS: Record<string, string> = { sent: "Awaiting your reply", accepted: "Accepted", declined: "Declined", partially_paid: "Part paid", paid: "Paid", void: "Void" };

export default function SharedDoc({ doc, token }: { doc: any; token: string }) {
  const router = useRouter(); const [pending, start] = useTransition();
  const [name, setName] = useState(""); const [msg, setMsg] = useState<string | null>(null);
  const quote = doc.kind === "quote";
  const respond = (decision: "accept" | "decline") => start(async () => {
    const r = await respondToQuote(token, decision, name.trim());
    if (!r.success) { setMsg(r.message); return; }
    setMsg(decision === "accept" ? "Thank you. Your acceptance was sent." : "Your reply was sent."); router.refresh();
  });
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8 print:p-0">
      <article className="rounded-2xl border bg-white p-6 text-sm text-slate-800 print:border-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-primary pb-4">
          <div><h1 className="text-xl font-semibold">{doc.from.name}</h1><p className="text-xs text-muted-foreground">{[doc.from.email, doc.from.phone].filter(Boolean).join(" · ")}{doc.from.verified ? " · Identity verified on RentCreeb" : ""}</p></div>
          <div className="text-right"><p className="text-lg font-bold">{quote ? "QUOTATION" : "INVOICE"}</p><p>{doc.number}</p>
            <span className="mt-1 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">{doc.expired ? "Expired" : STATUS[doc.status] ?? doc.status}</span></div>
        </header>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">{quote ? "Prepared for" : "Bill to"}</p><p className="font-semibold">{doc.to.name}</p>
            <p className="whitespace-pre-line text-xs text-muted-foreground">{[doc.to.email, doc.to.phone, doc.to.address].filter(Boolean).join("\n")}</p></div>
          <div className="text-xs"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Details</p><p>Date: {day(doc.issueDate)}</p>
            {!quote && doc.dueDate ? <p>Due: {day(doc.dueDate)}</p> : null}{quote && doc.validUntil ? <p>Valid until: {day(doc.validUntil)}</p> : null}</div>
        </div>
        <table className="mt-5 w-full text-xs">
          <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Unit price</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>{doc.lines.map((l: any, i: number) => <tr key={i} className="border-b"><td className="py-2">{l.description}</td><td className="py-2 text-right">{l.qty}</td><td className="py-2 text-right">{naira(l.unitKobo)}</td><td className="py-2 text-right">{naira(Math.round(l.qty * l.unitKobo))}</td></tr>)}</tbody>
        </table>
        <div className="ml-auto mt-3 flex max-w-xs flex-col gap-1 text-xs">
          <p className="flex justify-between"><span>Subtotal</span><span>{naira(doc.subtotalKobo)}</span></p>
          {doc.discountKobo ? <p className="flex justify-between"><span>Discount</span><span>−{naira(doc.discountKobo)}</span></p> : null}
          {doc.vatPct ? <p className="flex justify-between"><span>VAT ({doc.vatPct}%)</span><span>{naira(doc.vatKobo)}</span></p> : null}
          <p className="flex justify-between border-t-2 border-slate-800 pt-1 text-sm font-bold"><span>Total</span><span>{naira(doc.totalKobo)}</span></p>
          {doc.paidKobo ? <><p className="flex justify-between"><span>Paid</span><span>{naira(doc.paidKobo)}</span></p><p className="flex justify-between font-semibold"><span>Balance</span><span>{naira(doc.balanceKobo)}</span></p></> : null}
        </div>
        {doc.notes ? <><p className="mt-5 text-[11px] uppercase tracking-wide text-muted-foreground">Notes</p><p className="whitespace-pre-wrap text-xs">{doc.notes}</p></> : null}
        {doc.terms ? <><p className="mt-4 text-[11px] uppercase tracking-wide text-muted-foreground">Terms</p><p className="whitespace-pre-wrap text-xs text-muted-foreground">{doc.terms}</p></> : null}
        {doc.decidedAt ? <p className="mt-4 text-xs">{STATUS[doc.status]} by {doc.decidedBy} on {day(doc.decidedAt)}.</p> : null}
        <p className="mt-6 text-[11px] text-muted-foreground">Issued through RentCreeb. Payment is arranged directly with {doc.from.name}; RentCreeb does not collect payment for this document. Never pay anyone who contacts you claiming to be RentCreeb.</p>
      </article>
      {doc.canRespond ? (
        <section className="flex flex-col gap-2 rounded-2xl border bg-white p-4 print:hidden">
          <p className="text-sm font-semibold text-slate-800">Reply to this quote</p>
          <input className="rounded-xl border px-3 py-2 text-xs" placeholder="Your full name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          <div className="flex gap-2"><Button size="sm" disabled={pending || name.trim().length < 2} onClick={() => respond("accept")}>Accept quote</Button>
            <Button size="sm" variant="outline" disabled={pending || name.trim().length < 2} onClick={() => respond("decline")}>Decline</Button></div>
        </section>
      ) : null}
      {msg ? <p className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 print:hidden">{msg}</p> : null}
      <Button className="self-center print:hidden" variant="outline" onClick={() => window.print()}>Print / save as PDF</Button>
    </main>
  );
}
