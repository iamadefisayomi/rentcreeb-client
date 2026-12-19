"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { declineAgreement, signAgreement } from "@/actions/agreementDocs";

const day = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" }) : "");
const STATUS: Record<string, string> = { sent: "Waiting for signatures", signed: "Signed by everyone", declined: "Declined", void: "Withdrawn" };

export default function SignAgreement({ doc, token }: { doc: any; token: string }) {
  const router = useRouter(); const [pending, start] = useTransition();
  const [name, setName] = useState(""); const [agree, setAgree] = useState(false);
  const [declining, setDeclining] = useState(false); const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const sign = () => start(async () => {
    const r = await signAgreement(token, name.trim());
    if (!r.success) { setMsg(r.message); return; }
    setMsg("Thank you. Your signature was recorded and the other parties were told."); router.refresh();
  });
  const decline = () => start(async () => {
    const r = await declineAgreement(token, reason.trim());
    if (!r.success) { setMsg(r.message); return; }
    setMsg("Your reply was sent."); router.refresh();
  });
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8 print:p-0">
      <article className="rounded-2xl border bg-white p-6 text-xs text-slate-800 print:border-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-primary pb-4">
          <div>
            <h1 className="text-2xl font-semibold">{doc.title}</h1>
            <p className="mt-1 text-muted-foreground">You sign as {doc.you.label}: {doc.you.name}</p>
          </div>
          <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">{STATUS[doc.status] ?? doc.status}</span>
        </header>
        <ol className="mt-4 flex flex-col gap-3">
          {doc.clauses.map((c: any, i: number) => (
            <li key={i}><p className="font-semibold">{i + 1}. {c.heading}</p><p className="mt-1 whitespace-pre-wrap leading-relaxed">{c.body}</p></li>
          ))}
        </ol>
        <div className="mt-5 flex flex-col gap-1 border-t pt-3">
          {doc.parties.map((p: any, i: number) => (
            <p key={i}>{p.label}: {p.name} · {p.signedAt ? `signed ${day(p.signedAt)}` : "not signed yet"}</p>
          ))}
        </div>
        <p className="mt-6 text-[11px] text-muted-foreground">Sent through RentCreeb. Only sign if you agree to these terms. RentCreeb never asks you to pay anything to sign, and never asks for your bank PIN or OTP.</p>
      </article>
      {doc.canSign && !declining ? (
        <section className="flex flex-col gap-2 rounded-2xl border bg-white p-4 text-xs print:hidden">
          <p className="text-sm font-semibold text-slate-800">Sign</p>
          <input className="rounded-xl border px-3 py-2" placeholder={`Your full name (${doc.you.name})`} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          <label className="flex items-start gap-2"><input type="checkbox" className="mt-0.5" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I have read the whole agreement. I agree to its terms and that typing my name is my electronic signature.</span></label>
          <div className="flex gap-2">
            <Button size="sm" disabled={pending || name.trim().length < 2 || !agree} onClick={sign}>Sign agreement</Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setDeclining(true)}>I don&apos;t agree</Button>
          </div>
        </section>
      ) : null}
      {doc.canSign && declining ? (
        <section className="flex flex-col gap-2 rounded-2xl border bg-white p-4 text-xs print:hidden">
          <p className="text-sm font-semibold text-slate-800">Decline or ask for changes</p>
          <textarea className="min-h-20 rounded-xl border px-3 py-2" placeholder="What should change? (optional)" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" disabled={pending} onClick={decline}>Send</Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setDeclining(false)}>Back</Button>
          </div>
        </section>
      ) : null}
      {doc.you.signedAt ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">You signed as {doc.you.signature} on {day(doc.you.signedAt)}.</p> : null}
      {msg ? <p className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 print:hidden">{msg}</p> : null}
      <Button className="self-center print:hidden" variant="outline" onClick={() => window.print()}>Print / save as PDF</Button>
    </main>
  );
}
