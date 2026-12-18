"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { declineUndertaking, signUndertaking } from "@/actions/guarantors";

const day = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" }) : "");
const STATUS: Record<string, string> = { sent: "Waiting for your signature", signed: "Signed", declined: "Declined", void: "Withdrawn" };

export default function Undertaking({ doc, token }: { doc: any; token: string }) {
  const router = useRouter(); const [pending, start] = useTransition();
  const [name, setName] = useState(""); const [agree, setAgree] = useState(false);
  const [declining, setDeclining] = useState(false); const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const sign = () => start(async () => {
    const r = await signUndertaking(token, name.trim());
    if (!r.success) { setMsg(r.message); return; }
    setMsg("Thank you. Your signature was recorded and the landlord and tenant were told."); router.refresh();
  });
  const decline = () => start(async () => {
    const r = await declineUndertaking(token, reason.trim());
    if (!r.success) { setMsg(r.message); return; }
    setMsg("Your reply was sent."); router.refresh();
  });
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8 print:p-0">
      <article className="rounded-2xl border bg-white p-6 text-xs text-slate-800 print:border-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-primary pb-4">
          <div>
            <h1 className="text-2xl font-semibold">{doc.title}</h1>
            <p className="mt-1 text-muted-foreground">For {doc.tenantName}&apos;s tenancy of {doc.propertyAddress}, with {doc.landlordName}</p>
          </div>
          <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">{STATUS[doc.status] ?? doc.status}</span>
        </header>
        {doc.liabilityCap ? <p className="mt-4 rounded-xl bg-slate-50 p-3">Your total liability is limited to <b>₦{doc.liabilityCap}</b>.</p> : null}
        <ol className="mt-4 flex flex-col gap-3">
          {doc.clauses.map((c: any, i: number) => (
            <li key={i}><p className="font-semibold">{i + 1}. {c.heading}</p><p className="mt-1 whitespace-pre-wrap leading-relaxed">{c.body}</p></li>
          ))}
        </ol>
        {doc.signedAt ? <p className="mt-5 font-medium">Signed electronically by {doc.signedBy} on {day(doc.signedAt)}.</p> : null}
        <p className="mt-6 text-[11px] text-muted-foreground">Sent through RentCreeb. Only sign if you know the tenant and agree to these terms. RentCreeb never asks a guarantor to pay anything to sign, and never asks for your bank PIN or OTP.</p>
      </article>
      {doc.canSign && !declining ? (
        <section className="flex flex-col gap-2 rounded-2xl border bg-white p-4 text-xs print:hidden">
          <p className="text-sm font-semibold text-slate-800">Sign as guarantor</p>
          <input className="rounded-xl border px-3 py-2" placeholder={`Your full name (${doc.guarantorName})`} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          <label className="flex items-start gap-2"><input type="checkbox" className="mt-0.5" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I have read the whole undertaking. I agree to its terms and that typing my name is my electronic signature.</span></label>
          <div className="flex gap-2">
            <Button size="sm" disabled={pending || name.trim().length < 2 || !agree} onClick={sign}>Sign undertaking</Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setDeclining(true)}>I don&apos;t agree</Button>
          </div>
        </section>
      ) : null}
      {doc.canSign && declining ? (
        <section className="flex flex-col gap-2 rounded-2xl border bg-white p-4 text-xs print:hidden">
          <p className="text-sm font-semibold text-slate-800">Decline to be guarantor</p>
          <textarea className="min-h-20 rounded-xl border px-3 py-2" placeholder="Reason (optional): the landlord and tenant will see it" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" disabled={pending} onClick={decline}>Decline</Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setDeclining(false)}>Back</Button>
          </div>
        </section>
      ) : null}
      {msg ? <p className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 print:hidden">{msg}</p> : null}
      <Button className="self-center print:hidden" variant="outline" onClick={() => window.print()}>Print / save as PDF</Button>
    </main>
  );
}
