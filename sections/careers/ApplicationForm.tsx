"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, Link2, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitApplication } from "@/actions/careers";
import { authClient } from "@/auth-client";
import SignInToApply from "./SignInToApply";

export const TEAMS = ["Engineering", "Product & design", "Customer support & operations", "Partnerships & sales", "Marketing & community", "Field operations (verification, artisan onboarding)", "Not sure yet"];

const field = "h-11 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary";
const label = "text-xs font-medium text-slate-700";
const MAX = 10 * 1024 * 1024;
const size = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * Apply for a role (roleId set) or send a general application. Needs a RentCreeb account: signed-out visitors see a
 * Google sign-in modal first (SignInToApply), then come back here with their name and email filled in. The CV is
 * uploaded (PDF / Word, up to 10 MB) or shared as a link. Applications show under "Your applications" on /careers.
 */
export default function ApplicationForm({ roleId, roleTitle }: { roleId?: string; roleTitle?: string }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <div id="apply" className="h-64 scroll-mt-24 animate-pulse rounded-2xl border bg-white" aria-busy="true" />;
  if (!session?.user) return <div id="apply" className="scroll-mt-24"><SignInToApply roleTitle={roleTitle} /></div>;
  return <div id="apply" className="scroll-mt-24"><Form roleId={roleId} roleTitle={roleTitle} user={session.user} /></div>;
}

function Form({ roleId, roleTitle, user }: { roleId?: string; roleTitle?: string; user: { name: string; email: string } }) {
  const [cv, setCv] = useState<File | null>(null);
  const [useLink, setUseLink] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ statusUrl: string | null } | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined | null) => {
    if (!f) return;
    if (f.size > MAX) { setError("Your CV must be 10 MB or smaller."); return; }
    if (!/\.(pdf|docx?)$/i.test(f.name)) { setError("Upload your CV as a PDF or Word document (.pdf, .doc, .docx)."); return; }
    setError(null); setCv(f);
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.delete("cv");
    if (!useLink) {
      if (!cv) { setError("Upload your CV, or choose “Share a link instead”."); return; }
      fd.append("cv", cv, cv.name);
      fd.delete("cvLink");
    }
    if (roleId) fd.set("roleId", roleId);
    start(async () => {
      const res = await submitApplication(fd);
      if (res.success) { setDone({ statusUrl: res.data?.statusUrl ?? null }); window.scrollTo({ top: 0, behavior: "smooth" }); }
      else setError(res.message);
    });
  };

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-white p-8 text-center">
        <CheckCircle2 className="size-12 text-emerald-600" />
        <h3 className="text-base font-semibold text-slate-800">Application sent</h3>
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          Thank you for applying{roleTitle ? ` for ${roleTitle}` : ""}. We have emailed you a confirmation. You can follow your application, read messages from us and reply from your application page, or any time under &ldquo;Your applications&rdquo; on the careers page.
        </p>
        {done.statusUrl && <Link href={done.statusUrl} className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90">View your application</Link>}
        <Link href="/careers" className="text-[11px] font-medium text-primary hover:underline">See other open roles</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border bg-white p-5 md:p-7" noValidate>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-slate-800">{roleTitle ? "Apply for this role" : "Send a general application"}</h2>
        <p className="text-xs text-muted-foreground">Signed in as <b className="font-medium text-slate-700">{user.email}</b>. It takes about 3 minutes.</p>
      </div>
      {/* Honeypot: hidden from people, bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5"><span className={label}>Full name *</span><input name="name" required autoComplete="name" maxLength={120} defaultValue={user.name} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Email *</span><input name="email" required type="email" autoComplete="email" maxLength={200} defaultValue={user.email} readOnly={!!user.email} className={field + (user.email ? " cursor-not-allowed text-slate-500" : "")} title={user.email ? "Your account email: we contact you here" : undefined} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Phone</span><input name="phone" type="tel" autoComplete="tel" maxLength={30} className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Where are you based?</span><input name="location" placeholder="e.g. Lagos" maxLength={120} className={field} /></label>
      </div>
      {!roleId && (
        <label className="flex flex-col gap-1.5"><span className={label}>Team you are interested in</span>
          <select name="team" defaultValue={TEAMS[0]} className={field}>{TEAMS.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
      )}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between"><span className={label}>Your CV *</span>
          <button type="button" onClick={() => { setUseLink(!useLink); setError(null); }} className="text-[11px] font-medium text-primary hover:underline">
            {useLink ? "Upload a file instead" : "Share a link instead"}
          </button>
        </div>
        {useLink ? (
          <div className="flex items-center gap-2"><Link2 className="size-4 shrink-0 text-slate-400" /><input name="cvLink" type="url" placeholder="https://drive.google.com/…" className={field} /></div>
        ) : cv ? (
          <div className="flex items-center gap-3 rounded-xl border-2 border-primary/30 bg-primary/5 p-3">
            <FileText className="size-8 shrink-0 text-primary" />
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-800">{cv.name}</p><p className="text-[11px] text-muted-foreground">{size(cv.size)}</p></div>
            <button type="button" onClick={() => { setCv(null); if (input.current) input.current.value = ""; }} aria-label="Remove file" className="rounded-md p-1.5 text-slate-500 hover:bg-white"><X className="size-4" /></button>
          </div>
        ) : (
          <button type="button" onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
            className={`flex flex-col items-center gap-1.5 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${drag ? "border-primary bg-primary/5" : "border-slate-200 bg-slate-50 hover:border-primary/50"}`}>
            <UploadCloud className="size-7 text-primary" />
            <span className="text-xs font-medium text-slate-700">Click to upload or drag your CV here</span>
            <span className="text-[11px] text-muted-foreground">PDF or Word, up to 10 MB</span>
          </button>
        )}
        <input ref={input} type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </div>

      <label className="flex flex-col gap-1.5"><span className={label}>LinkedIn or portfolio</span><input name="profileUrl" type="url" placeholder="https://" className={field} /></label>
      <label className="flex flex-col gap-1.5"><span className={label}>{roleTitle ? "Cover letter *" : "Why RentCreeb? *"}</span>
        <textarea name="coverLetter" required rows={6} minLength={20} maxLength={5000}
          placeholder={roleTitle ? "Tell us about your experience and why you are a great fit for this role." : "A few lines about your experience and what you would like to work on."}
          className="w-full resize-y rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary" />
      </label>
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-700">{error}</p>}
      <Button type="submit" className="h-11 text-xs" loading={pending}>Submit application</Button>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        We use your details only to consider you for roles at RentCreeb. See our <Link href="/privacy" className="text-primary underline underline-offset-2">Privacy Policy</Link>.
      </p>
    </form>
  );
}
