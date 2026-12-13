"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applyForCareer } from "@/actions/enquiry";

export const TEAMS = ["Engineering", "Product & design", "Customer support & operations", "Partnerships & sales", "Marketing & community", "Field operations (verification, artisan onboarding)", "Not sure yet"];

const field = "h-11 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary";
const label = "text-xs font-medium text-slate-700";

/** General application → RentCreeb inbox via the backend contact form; CV and profile are shared as links. */
export default function ApplicationForm() {
  const [v, setV] = useState({ name: "", email: "", phone: "", team: TEAMS[0], location: "", profileUrl: "", cvUrl: "", message: "" });
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await applyForCareer(v);
      if (res.success) setSent(true); else setError(res.message);
    });
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-white p-8 text-center">
        <CheckCircle2 className="size-10 text-emerald-600" />
        <h3 className="text-sm font-semibold text-slate-800">Application received</h3>
        <p className="max-w-sm text-xs text-muted-foreground">Thanks for your interest in RentCreeb. We have emailed you a confirmation and will be in touch if there is a fit.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border bg-white p-5 md:p-8">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-slate-800">Send a general application</h3>
        <p className="text-xs text-muted-foreground">Tell us who you are and where you could help. We keep every application on file for upcoming roles.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5"><span className={label}>Full name *</span><input required autoComplete="name" value={v.name} onChange={set("name")} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Email *</span><input required type="email" autoComplete="email" value={v.email} onChange={set("email")} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Phone (optional)</span><input type="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Where are you based?</span><input placeholder="e.g. Lagos, remote" value={v.location} onChange={set("location")} className={field} /></label>
      </div>
      <label className="flex flex-col gap-1.5"><span className={label}>Team you are interested in</span>
        <select value={v.team} onChange={set("team")} className={field}>{TEAMS.map((t) => <option key={t}>{t}</option>)}</select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5"><span className={label}>LinkedIn or portfolio</span><input type="url" placeholder="https://" value={v.profileUrl} onChange={set("profileUrl")} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Link to your CV</span><input type="url" placeholder="Google Drive, Dropbox…" value={v.cvUrl} onChange={set("cvUrl")} className={field} /></label>
      </div>
      <label className="flex flex-col gap-1.5"><span className={label}>Why RentCreeb? *</span>
        <textarea required rows={5} maxLength={3000} value={v.message} onChange={set("message")} placeholder="A few lines about your experience and what you would like to work on."
          className="w-full resize-y rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary" />
      </label>
      {error && <p className="rounded-md border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-700">{error}</p>}
      <Button type="submit" className="h-11 text-xs" loading={pending}>Send application</Button>
      <p className="text-[11px] text-muted-foreground">Make sure your CV link can be opened by anyone with the link. We use your details only to consider you for roles; see our <Link href="/privacy" className="text-primary underline underline-offset-2">Privacy Policy</Link>.</p>
    </form>
  );
}
