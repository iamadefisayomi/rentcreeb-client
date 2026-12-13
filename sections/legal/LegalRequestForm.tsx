"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { requestLegalSupport } from "@/actions/enquiry";

export const LEGAL_TOPICS = [
  "Tenancy agreement review",
  "Drafting a tenancy agreement",
  "Rent or deposit dispute",
  "Notice to quit / eviction",
  "Property title or ownership check",
  "Landlord–tenant rights",
  "Agent or listing complaint",
  "Something else",
];
const ROLES = ["Tenant", "Landlord", "Agent / estate manager", "Other"];

const field = "h-11 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary";
const label = "text-xs font-medium text-slate-700";

/** Legal support request → RentCreeb inbox via the backend contact form (sender gets a confirmation email). */
export default function LegalRequestForm() {
  const [role, setRole] = useState(ROLES[0]);
  const [topic, setTopic] = useState(LEGAL_TOPICS[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [details, setDetails] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await requestLegalSupport({ name, email, phone, role, topic, location, urgent, details });
      if (res.success) setSent(true); else setError(res.message);
    });
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-white p-8 text-center">
        <CheckCircle2 className="size-10 text-emerald-600" />
        <h3 className="text-sm font-semibold text-slate-800">Request received</h3>
        <p className="max-w-sm text-xs text-muted-foreground">We have emailed you a confirmation. Our team will review your request and get back to you, usually within 2–3 business days.</p>
        <Button variant="outline" className="h-10 text-xs" onClick={() => { setSent(false); setDetails(""); }}>Send another request</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border bg-white p-5 md:p-8">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-slate-800">Request legal support</h3>
        <p className="text-xs text-muted-foreground">Tell us what is going on. The more detail, the faster we can help.</p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={cn(label, "mb-2")}>I am a</legend>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)}
              className={cn("rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors", role === r ? "border-primary bg-primary text-white" : "bg-white text-slate-700 hover:border-primary")}>{r}</button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5"><span className={label}>What do you need help with?</span>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className={field}>
          {LEGAL_TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5"><span className={label}>Full name *</span><input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Email *</span><input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Phone (optional)</span><input type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Property location (optional)</span><input placeholder="e.g. Yaba, Lagos" value={location} onChange={(e) => setLocation(e.target.value)} className={field} /></label>
      </div>

      <label className="flex flex-col gap-1.5"><span className={label}>Describe your situation *</span>
        <textarea required minLength={20} rows={5} maxLength={4000} value={details} onChange={(e) => setDetails(e.target.value)}
          placeholder="What happened, when, who is involved and what outcome you want. Please don't include bank or card details."
          className="w-full resize-y rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary" />
      </label>

      <label className="flex items-start gap-2 text-[11px] text-slate-700"><input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="mt-0.5 size-3.5 accent-[hsl(var(--primary))]" />This is time-sensitive (for example, a notice deadline is close).</label>
      <label className="flex items-start gap-2 text-[11px] text-slate-700"><input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-3.5 accent-[hsl(var(--primary))]" />
        <span>I understand RentCreeb is not a law firm and may share my request with a legal partner to help me. <Link href="/privacy" className="text-primary underline underline-offset-2">Privacy Policy</Link></span>
      </label>

      {error && <p className="rounded-md border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-700">{error}</p>}
      <Button type="submit" className="h-11 text-xs" loading={pending} disabled={!consent}>Submit request</Button>
    </form>
  );
}
