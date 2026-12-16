"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Camera, CheckCircle2, Clock, ExternalLink, FileUp, IdCard, Lock, RefreshCw, ShieldCheck, Upload, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { confirmNinPayment, payForNinCheck, requestManualReview, startNinCheck, type NinResult, type VerificationState } from "@/actions/verification";

/** Details typed before paying, so the check can start by itself when Paystack sends the person back. Kept for this tab only. */
const SAVED = "rc_nin_details";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const field = "h-11 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary";
const label = "text-xs font-medium text-slate-700";

type Step = "intro" | "details" | "submitting" | "result";

export default function VerificationCenter({ state, returnedFromPayment, paymentReference, returnedFromCheck }: { state: VerificationState | null; returnedFromPayment: boolean; paymentReference?: string; returnedFromCheck: boolean }) {
  const router = useRouter();
  // Back from Paystack: confirm the payment with Paystack ourselves (never wait for its webhook), then start the check
  // with the details typed before paying and open ninja.ng straight away.
  const [resume, setResume] = useState<{ busy: boolean; error?: string } | null>(returnedFromPayment ? { busy: true } : null);
  const ran = useRef(false);
  useEffect(() => {
    if (!returnedFromPayment || ran.current) return;
    ran.current = true;
    (async () => {
      const paid = paymentReference ? await confirmNinPayment(paymentReference) : { success: true as const };
      if (!paid.success) return setResume({ busy: false, error: paid.message });
      let saved: any = null;
      try { saved = JSON.parse(sessionStorage.getItem(SAVED) ?? "null"); } catch { /* nothing saved */ }
      if (!saved?.firstName || !saved?.dateOfBirth) { setResume(null); router.replace("/dashboard/account/verification"); return; } // details form, check paid
      const r = await startNinCheck({ ...saved, returnUrl: `${window.location.origin}/dashboard/account/verification?checked=1` });
      if (r.outcome === "redirect") { sessionStorage.removeItem(SAVED); window.location.href = r.url; return; }
      setResume({ busy: false, error: r.message });
      router.replace("/dashboard/account/verification");
    })();
  }, [returnedFromPayment, paymentReference, router]);
  // Back from the check (ninja.ng or Bytid's face check): the result usually lands within seconds. Re-read the status (which asks ninja.ng) for up to ~1 minute.
  const polls = useRef(0);
  const waiting = returnedFromCheck && !!state?.pending;
  useEffect(() => {
    if (!waiting || polls.current >= 15) return;
    const t = setTimeout(() => { polls.current += 1; router.refresh(); }, 4000);
    return () => clearTimeout(t);
  }, [waiting, state, router]);

  if (!state) return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">We could not load your verification status. Please refresh the page.</p>;

  if (state.ninVerified || state.status === "verified") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><BadgeCheck className="size-8" /></span>
          <h2 className="text-sm font-semibold text-slate-800">Your identity is verified</h2>
          <p className="max-w-md text-xs text-muted-foreground">Verified with your NIN. You have full access to RentCreeb on the website and in the app, and a verified badge on your profile.</p>
        </div>
      </Card>
    );
  }

  if (state.inReview) {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-blue-50 text-primary"><Clock className="size-8" /></span>
          <h2 className="text-sm font-semibold text-slate-800">Your verification is being reviewed</h2>
          <p className="max-w-md text-xs text-muted-foreground">Our team is checking your details and will confirm by email, usually within 24 hours. You don&apos;t need to do anything else.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {resume?.busy && (
        <Card><div className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="size-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-xs font-medium text-slate-700">Payment received. Opening the secure verification page…</p>
        </div></Card>
      )}
      {resume?.error && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{resume.error}</p>}
      {resume?.busy ? null : state.pending ? <PendingCheck state={state} waiting={waiting && polls.current < 15} />
        : <>
          {state.last?.status === "failed" && state.last.message && state.last.reason !== "REPLACED" && (
            <p className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"><XCircle className="mt-0.5 size-4 shrink-0" /><span><b>Your last check did not pass.</b> {state.last.message}</span></p>
          )}
          <NinFlow state={state} />
        </>}
      <ManualReview />
    </div>
  );
}

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn("rounded-2xl border bg-white p-5 md:p-6", className)}>{children}</section>;
}

/** A check started on ninja.ng and not finished: continue it, or wait for the result. */
function PendingCheck({ state, waiting }: { state: VerificationState; waiting: boolean }) {
  const router = useRouter();
  const [checking, start] = useTransition();
  const p = state.pending!;
  return (
    <Card>
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-blue-50 text-primary">{waiting ? <span className="size-7 animate-spin rounded-full border-4 border-primary/20 border-t-primary" /> : <Clock className="size-8" />}</span>
        <h2 className="text-sm font-semibold text-slate-800">{waiting ? "Getting your result…" : "Your NIN check is in progress"}</h2>
        <p className="max-w-md text-xs text-muted-foreground">
          {waiting ? "We are matching your face with your NIN photo. This usually takes a few seconds. You can leave this page: we will also let you know by notification." : "If you have not finished the steps on our verification partner's page yet, continue there. If you already finished, your result will show here shortly."}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {p.url && <Button className="h-10 text-xs" onClick={() => { window.location.href = p.url!; }}><ExternalLink className="mr-1 size-3.5" /> Continue verification</Button>}
          <Button variant="outline" className="h-10 text-xs" loading={checking} onClick={() => start(() => router.refresh())}><RefreshCw className="mr-1 size-3.5" /> Check result</Button>
        </div>
        {p.expiresAt && <p className="text-[10px] text-muted-foreground">The link is open until {new Date(p.expiresAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}. An unused link costs nothing.</p>}
      </div>
    </Card>
  );
}

function NinFlow({ state }: { state: VerificationState }) {
  const [step, setStep] = useState<Step>("intro");
  const [consent, setConsent] = useState(false);
  // Prefilled from the profile. Bytid: the NIN is typed here, once. ninja.ng: typed on its page (it can't be pre-filled).
  const askNin = state.provider === "bytid";
  const [d, setD] = useState({ nin: "", firstName: state.profile.firstName, middleName: "", lastName: state.profile.lastName, dateOfBirth: state.profile.dateOfBirth });
  const [result, setResult] = useState<NinResult | null>(null);
  const [paying, startPay] = useTransition();
  const [payError, setPayError] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const needsPayment = state.feeKobo > 0 && state.paidChecks < 1;
  const locked = state.attemptsRemaining === 0;
  const ninOk = /^\d{11}$/.test(d.nin);
  const detailsOk = !!d.firstName.trim() && !!d.lastName.trim() && !!d.dateOfBirth && (!askNin || ninOk);
  const go = (s: Step) => { setStep(s); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  // Pay, then come back and start: the details are kept in this tab so the check opens by itself after Paystack.
  const pay = () => startPay(async () => {
    setPayError(null);
    try { sessionStorage.setItem(SAVED, JSON.stringify({ ...d, consent })); } catch { /* private mode: they fill the form again */ }
    const res = await payForNinCheck();
    if (!res.success) return void setPayError(res.message);
    if (res.url) window.location.href = res.url; else await submit(); // a paid check was already waiting
  });

  const submit = async () => {
    go("submitting");
    // Bytid sends the person back here after the face check; loading this page then finishes the check.
    const r = await startNinCheck({ ...d, nin: askNin ? d.nin : undefined, consent, returnUrl: `${window.location.origin}/dashboard/account/verification?checked=1` });
    if (r.outcome === "redirect") { window.location.href = r.url; return; }
    setResult(r);
    go("result");
  };

  return (
    <Card>
      <div ref={top} className="scroll-mt-24" />
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><IdCard className="size-4 text-primary" /> Verify with your NIN</h2>
        {step !== "intro" && step !== "result" && <Steps step={step} />}
      </div>

      {step === "intro" && (
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            We confirm your identity with the National Identity Management Commission (NIMC) through our licensed verification partner, ninja.ng. You enter your details here, then take a selfie and a quick liveness check on their secure page. It takes about two minutes and works on any phone or computer with a camera.
          </p>
          <ul className="grid gap-2 sm:grid-cols-3">
            {(askNin
              ? [[IdCard, "Your 11-digit NIN", "From your NIN slip or ID card"], [ShieldCheck, "Confirm your details", "Name and date of birth, filled in for you"], [Camera, "A quick face check", "About 20 seconds, on your camera"]]
              : [[ShieldCheck, "Confirm your details", "Name and date of birth, filled in for you"], [IdCard, "Enter your NIN once", "On ninja.ng's secure page"], [Camera, "Selfie and liveness check", "Good light, face the camera"]]).map(([Icon, t, s]) => {
              const I = Icon as typeof IdCard;
              return <li key={t as string} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3"><I className="mt-0.5 size-4 shrink-0 text-primary" /><span><span className="block text-xs font-medium text-slate-800">{t as string}</span><span className="text-[11px] text-muted-foreground">{s as string}</span></span></li>;
            })}
          </ul>
          {state.feeKobo > 0 && (
            <p className="rounded-xl bg-blue-50 p-3 text-[11px] text-slate-700">
              Each automatic check costs <b>{naira(state.feeKobo)}</b>, paid securely with Paystack. {state.paidChecks > 0 ? <>You have <b>{state.paidChecks}</b> paid check{state.paidChecks > 1 ? "s" : ""} ready.</> : "If our partner cannot run the check, you get the check back."}
            </p>
          )}
          {state.feeKobo === 0 && state.attemptsRemaining != null && (
            <p className="text-[11px] text-muted-foreground">{state.attemptsRemaining} automatic attempt{state.attemptsRemaining === 1 ? "" : "s"} left.</p>
          )}
          <label className="flex items-start gap-2 text-[11px] text-slate-700">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-3.5 accent-[hsl(var(--primary))]" />
            <span>I agree that RentCreeb and its verification partner may check my NIN, details and selfie with NIMC to confirm my identity. My selfie is used only for verification and fraud prevention.</span>
          </label>
          {payError && <p className="text-[11px] text-red-600">{payError}</p>}
          {locked ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">You have used all your automatic attempts. Please ask for a manual review below.</p>
          ) : (
            <Button className="h-11 text-xs" disabled={!consent} onClick={() => go("details")}>Start verification</Button>
          )}
          <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><Lock className="size-3" /> Your NIN is never shown in full and is sent over an encrypted connection.</p>
        </div>
      )}

      {step === "details" && (
        <div className="flex flex-col gap-4">
          {askNin && (
            <label className="flex flex-col gap-1.5"><span className={label}>NIN (11 digits) *</span>
              <input inputMode="numeric" autoComplete="off" maxLength={11} value={d.nin} onChange={(e) => setD({ ...d, nin: e.target.value.replace(/\D/g, "").slice(0, 11) })} className={cn(field, "tracking-[0.2em]")} placeholder="00000000000" />
              {d.nin && !ninOk && <span className="text-[11px] text-red-600">Enter all 11 digits</span>}
            </label>
          )}
          <p className="text-[11px] text-muted-foreground">Check these match your NIN slip exactly: they are matched with your NIMC record.{askNin ? " Next comes a quick face check on your camera." : " You will enter your NIN on the next page."}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5"><span className={label}>First name *</span><input value={d.firstName} onChange={(e) => setD({ ...d, firstName: e.target.value })} className={field} /></label>
            <label className="flex flex-col gap-1.5"><span className={label}>Middle name</span><input value={d.middleName} onChange={(e) => setD({ ...d, middleName: e.target.value })} className={field} /></label>
            <label className="flex flex-col gap-1.5"><span className={label}>Last name *</span><input value={d.lastName} onChange={(e) => setD({ ...d, lastName: e.target.value })} className={field} /></label>
            <label className="flex flex-col gap-1.5"><span className={label}>Date of birth *</span><input type="date" max={new Date().toISOString().slice(0, 10)} value={d.dateOfBirth} onChange={(e) => setD({ ...d, dateOfBirth: e.target.value })} className={field} /></label>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="h-11 text-xs" onClick={() => go("intro")}>Back</Button>
            {needsPayment
              ? <Button className="h-11 flex-1 text-xs" disabled={!detailsOk} loading={paying} onClick={pay}>Pay {naira(state.feeKobo)} and continue <ExternalLink className="ml-1 size-3.5" /></Button>
              : <Button className="h-11 flex-1 text-xs" disabled={!detailsOk} onClick={submit}>Continue <ExternalLink className="ml-1 size-3.5" /></Button>}
          </div>
        </div>
      )}

      {step === "submitting" && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="size-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-xs font-medium text-slate-700">Opening the secure verification page…</p>
          <p className="text-[11px] text-muted-foreground">You will take your selfie there, then come back here automatically.</p>
        </div>
      )}

      {step === "result" && result && <Result result={result} onRetry={() => { setResult(null); go("details"); }} />}
    </Card>
  );
}

function Steps({ step }: { step: Step }) {
  return <span className="text-[11px] text-muted-foreground">Step {step === "details" ? 1 : 2} of 2</span>;
}

function Result({ result, onRetry }: { result: NinResult; onRetry: () => void }) {
  const router = useRouter();
  const ok = result.outcome === "verified";
  const review = result.outcome === "in_review";
  const left = "attemptsRemaining" in result ? result.attemptsRemaining : undefined;
  const canRetry = (result.outcome === "mismatch" || result.outcome === "not_found" || result.outcome === "error") && left !== 0;
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <span className={cn("flex size-14 items-center justify-center rounded-full", ok ? "bg-emerald-50 text-emerald-600" : review ? "bg-blue-50 text-primary" : "bg-red-50 text-red-600")}>
        {ok ? <CheckCircle2 className="size-8" /> : review ? <Clock className="size-8" /> : <XCircle className="size-8" />}
      </span>
      <h3 className="text-sm font-semibold text-slate-800">{ok ? "You're verified!" : review ? "Sent for review" : result.outcome === "payment_required" ? "Payment needed" : "We couldn't verify you yet"}</h3>
      <p className="max-w-md text-xs text-muted-foreground">{result.message}</p>
      {left != null && !ok && !review && <p className="text-[11px] text-muted-foreground">{left} automatic attempt{left === 1 ? "" : "s"} left.</p>}
      {(result.outcome === "mismatch") && <p className="max-w-md text-[11px] text-muted-foreground">Tips: use bright, even light, look straight at the camera, and make sure the details you typed match your NIN slip exactly.</p>}
      <div className="flex gap-2">
        {ok || review ? <Button className="h-10 text-xs" onClick={() => router.refresh()}>Done</Button> : null}
        {canRetry && <Button className="h-10 text-xs" onClick={onRetry}>Try again</Button>}
        {result.outcome === "payment_required" && <Button className="h-10 text-xs" onClick={() => window.location.reload()}>Pay and try again</Button>}
      </div>
    </div>
  );
}

const DOC_TYPES = [["nin_slip", "NIN slip"], ["national_id", "National ID card"], ["passport", "International passport"], ["drivers_licence", "Driver's licence"], ["voters_card", "Voter's card"], ["other", "Other"]];

/** Manual review with an ID document, for when the automatic check can't verify someone. */
function ManualReview() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [fileName, setFileName] = useState("");
  const [pending, start] = useTransition();
  const submit = (form: FormData) => start(async () => {
    const res = await requestManualReview(form);
    setMsg({ ok: res.success, text: res.message });
    if (res.success) router.refresh();
  });
  return (
    <Card className="bg-slate-50">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-3 text-left">
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-800"><FileUp className="size-4 text-primary" /> Can&apos;t verify automatically?</span>
        <span className="text-[11px] font-medium text-primary">{open ? "Hide" : "Ask for a manual review"}</span>
      </button>
      {open && (
        <form action={submit} className="mt-4 flex flex-col gap-3">
          <p className="text-[11px] text-muted-foreground">Upload a clear photo or PDF of an ID. Our team checks it by hand and confirms by email, usually within 1–2 business days.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5"><span className={label}>Document type</span>
              <select name="documentType" className={field}>{DOC_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            <label className="flex flex-col gap-1.5"><span className={label}>NIN (optional)</span><input name="nin" inputMode="numeric" maxLength={11} className={field} /></label>
          </div>
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed bg-white p-5 text-center hover:border-primary">
            <Upload className="size-5 text-primary" />
            <span className="text-xs font-medium text-slate-700">{fileName || "Choose a photo or PDF"}</span>
            <span className="text-[10px] text-muted-foreground">JPG, PNG or PDF, up to 8MB</span>
            <input name="document" type="file" accept="image/*,application/pdf" required className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} />
          </label>
          <label className="flex flex-col gap-1.5"><span className={label}>Note (optional)</span><textarea name="note" rows={2} maxLength={500} className="rounded-xl border-2 border-slate-100 bg-white p-3 text-xs outline-none focus:border-primary" placeholder="Anything we should know" /></label>
          {msg && <p className={cn("text-[11px]", msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p>}
          <Button type="submit" className="h-10 self-start text-xs" loading={pending}>Send for review</Button>
        </form>
      )}
    </Card>
  );
}
