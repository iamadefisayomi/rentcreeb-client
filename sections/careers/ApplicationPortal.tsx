"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, CheckCircle2, FileText, Gift, MapPin, MessageSquare, Paperclip, Phone, Send, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApplicationView } from "@/lib/careers";
import { respondToInterview, respondToOffer, sendApplicantMessage, withdrawApplication } from "@/actions/careers";

const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const MODE_ICON: Record<string, typeof Video> = { video: Video, phone: Phone, in_person: MapPin };

/** The applicant's private application page: progress, interviews, offer, and the conversation with RentCreeb. */
export default function ApplicationPortal({ token, data }: { token: string; data: ApplicationView }) {
  const router = useRouter();
  const { application: a, interviews, offer, timeline } = data;
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ success: boolean; message: string }>, after?: () => void) => start(async () => {
    const r = await fn();
    setFlash({ ok: r.success, text: r.message });
    if (r.success) { after?.(); router.refresh(); }
  });

  const terminal = a.stage === "rejected" || a.stage === "withdrawn";
  const stepAt = a.steps.findIndex((s) => s.key === a.stage);
  // Stages between the shown steps (assessment, references) sit just after "Interview".
  const reached = stepAt >= 0 ? stepAt : ["assessment", "references"].includes(a.stage) ? a.steps.findIndex((s) => s.key === "interview") : -1;
  const upcoming = interviews.filter((i) => i.status === "scheduled" && Date.parse(i.scheduled_at) > Date.now() - 2 * 3600e3);

  return (
    <div className="flex flex-col gap-5">
      {flash && (
        <div role="status" className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-xs ${flash.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          <span>{flash.text}</span><button type="button" onClick={() => setFlash(null)} aria-label="Dismiss"><X className="size-3.5" /></button>
        </div>
      )}

      {/* Status */}
      <section className="flex flex-col gap-5 rounded-2xl border bg-white p-5 md:p-7">
        <div className="flex flex-col gap-1">
          <p className="text-[11px] font-medium uppercase text-primary">Your application</p>
          <h1 className="text-xl font-semibold text-slate-800 md:text-2xl">{a.roleTitle}</h1>
          <p className="text-[11px] text-muted-foreground">Applied {fmt(a.appliedAt)} · {a.email}</p>
        </div>
        {terminal ? (
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-sm font-semibold text-slate-800">{a.stageLabel}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{a.stageAbout}</p></div>
        ) : (
          <>
            <ol className="grid grid-cols-5 gap-1">
              {a.steps.map((s, i) => {
                const done = i < reached || (i === reached && a.stage === "hired");
                const on = i === reached && a.stage !== "hired";
                return (
                  <li key={s.key} className="flex flex-col gap-2">
                    <span className={`h-1.5 rounded-full ${done ? "bg-primary" : on ? "bg-primary/60" : "bg-slate-200"}`} />
                    <span className={`flex items-center gap-1 text-[10px] font-medium md:text-[11px] ${done || on ? "text-slate-800" : "text-slate-400"}`}>
                      {done && <Check className="size-3 text-primary" />}{s.label}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="rounded-xl bg-primary/5 p-4"><p className="text-sm font-semibold text-slate-800">{a.stageLabel}</p><p className="mt-1 text-xs leading-relaxed text-slate-600">{a.stageAbout}</p></div>
          </>
        )}
      </section>

      {/* Offer */}
      {offer && (
        <section className="flex flex-col gap-4 rounded-2xl border-2 border-primary/30 bg-white p-5 md:p-7">
          <div className="flex items-center gap-2"><Gift className="size-5 text-primary" /><h2 className="text-base font-semibold text-slate-800">Your offer</h2>
            <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11px] font-medium ${offer.status === "accepted" ? "bg-emerald-50 text-emerald-700" : offer.status === "declined" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>
              {offer.status === "sent" ? "Waiting for your answer" : offer.status === "accepted" ? "Accepted" : "Declined"}
            </span>
          </div>
          {offer.message && <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{offer.message}</p>}
          <dl className="grid gap-3 text-xs sm:grid-cols-2">
            {([["Position", offer.title], ["Salary", offer.salary], ["Start date", day(offer.startDate)], ["Employment type", offer.employmentType], ["Benefits", offer.benefits], ["Please answer by", offer.expiresAt ? fmt(offer.expiresAt) : null]] as [string, string | null][])
              .filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-[11px] text-muted-foreground">{k}</dt><dd className="whitespace-pre-wrap font-medium text-slate-800">{v}</dd></div>)}
          </dl>
          {offer.letterUrl && <a href={offer.letterUrl} target="_blank" rel="noopener" className="inline-flex w-fit items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"><FileText className="size-4 text-primary" />{offer.letterName || "Offer letter"}</a>}
          {offer.status === "sent" && <OfferAnswer pending={pending} onAnswer={(d, note) => run(() => respondToOffer(token, d, note))} />}
        </section>
      )}

      {/* Interviews */}
      {interviews.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border bg-white p-5 md:p-7">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800"><CalendarClock className="size-5 text-primary" /> Interviews</h2>
          {interviews.map((iv) => {
            const Icon = MODE_ICON[iv.mode] ?? Video;
            const isUpcoming = upcoming.some((u) => u.id === iv.id);
            return (
              <div key={iv.id} className={`flex flex-col gap-2 rounded-xl border p-4 ${iv.status === "cancelled" ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-800">{iv.title}</p>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {iv.status === "cancelled" ? "Cancelled" : iv.status === "completed" ? "Done" : iv.applicant_response === "confirmed" ? "You confirmed" : iv.applicant_response === "reschedule_requested" ? "You asked for another time" : "Please confirm"}
                  </span>
                </div>
                <p className="text-xs text-slate-700">{iv.when} · {iv.duration_min} minutes</p>
                <p className="flex items-center gap-1.5 text-xs text-slate-600"><Icon className="size-3.5" />{iv.modeLabel}
                  {iv.location && (/^https?:\/\//.test(iv.location)
                    ? <a href={iv.location} target="_blank" rel="noopener noreferrer" className="ml-1 break-all font-medium text-primary hover:underline">Join link</a>
                    : <span className="ml-1 font-medium">{iv.location}</span>)}
                </p>
                {isUpcoming && iv.applicant_response === "pending" && (
                  <InterviewAnswer pending={pending} onAnswer={(r, note) => run(() => respondToInterview(token, iv.id, r, note))} />
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Conversation */}
      <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5 md:p-7">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800"><MessageSquare className="size-5 text-primary" /> Messages & updates</h2>
        <div className="flex flex-col gap-3">
          {timeline.map((e) => {
            const mine = e.from === "you";
            const plain = e.kind === "message" || e.kind === "reply";
            if (!plain) return <p key={e.id} className="self-center rounded-full border border-dashed px-3 py-1 text-center text-[11px] text-muted-foreground">{e.body} · {fmt(e.at)}</p>;
            return (
              <div key={e.id} className={`flex max-w-[85%] flex-col gap-1 rounded-2xl px-4 py-3 text-xs leading-relaxed ${mine ? "self-end rounded-br-sm bg-primary text-white" : "self-start rounded-bl-sm bg-slate-100 text-slate-800"}`}>
                <span className={`text-[10px] font-semibold ${mine ? "text-white/80" : "text-primary"}`}>{mine ? "You" : "RentCreeb"}</span>
                {e.body && <p className="whitespace-pre-wrap">{e.body}</p>}
                {e.files.filter((f) => f.url).map((f) => (
                  <a key={f.url!} href={f.url!} target="_blank" rel="noopener" className={`mt-1 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${mine ? "bg-white/15 text-white" : "bg-white text-slate-700"}`}>
                    <Paperclip className="size-3.5" />{f.name}
                  </a>
                ))}
                <span className={`text-[10px] ${mine ? "text-white/70" : "text-muted-foreground"}`}>{fmt(e.at)}</span>
              </div>
            );
          })}
        </div>
        {a.stage !== "withdrawn" && <Composer pending={pending} onSend={(fd, reset) => run(() => sendApplicantMessage(token, fd), reset)} />}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border bg-white p-5 text-xs md:flex-row md:items-center md:justify-between md:p-7">
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-slate-800">Your documents</p>
          <p className="text-muted-foreground">
            {a.cvUrl ? <a href={a.cvUrl} target="_blank" rel="noopener" className="font-medium text-primary hover:underline">{a.cvName || "Your CV"}</a> : a.cvLink ? <a href={a.cvLink} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">Your CV link</a> : "No CV on file"}
            {" · "}Send an updated CV or other documents as a message above.
          </p>
        </div>
        {a.canWithdraw && <Withdraw pending={pending} onWithdraw={(reason) => run(() => withdrawApplication(token, reason))} />}
      </section>

      <p className="text-center text-[11px] text-muted-foreground">
        This page is private to you: don&apos;t share the link. <Link href="/careers" className="font-medium text-primary hover:underline">See all open roles</Link>
      </p>
    </div>
  );
}

function OfferAnswer({ pending, onAnswer }: { pending: boolean; onAnswer: (d: "accept" | "decline", note?: string) => void }) {
  const [mode, setMode] = useState<null | "accept" | "decline">(null);
  const [note, setNote] = useState("");
  if (!mode) return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" className="h-10 text-xs" onClick={() => setMode("accept")}><CheckCircle2 className="mr-1.5 size-4" />Accept offer</Button>
      <Button type="button" variant="outline" className="h-10 text-xs" onClick={() => setMode("decline")}>Decline</Button>
    </div>
  );
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-medium text-slate-800">{mode === "accept" ? "Accept this offer?" : "Decline this offer?"}</p>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} placeholder={mode === "accept" ? "Anything you'd like to add (optional)" : "Would you tell us why? (optional)"}
        className="w-full rounded-lg border-2 border-slate-100 bg-white p-2.5 text-xs outline-none focus:border-primary" />
      <div className="flex gap-2">
        <Button type="button" className="h-9 text-xs" variant={mode === "accept" ? "default" : "destructive"} loading={pending} onClick={() => onAnswer(mode, note)}>{mode === "accept" ? "Yes, accept" : "Yes, decline"}</Button>
        <Button type="button" variant="outline" className="h-9 text-xs" onClick={() => setMode(null)}>Back</Button>
      </div>
    </div>
  );
}

function InterviewAnswer({ pending, onAnswer }: { pending: boolean; onAnswer: (r: "confirmed" | "reschedule_requested", note?: string) => void }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  if (!asking) return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" className="h-9 text-xs" loading={pending} onClick={() => onAnswer("confirmed")}>I&apos;ll be there</Button>
      <Button type="button" variant="outline" className="h-9 text-xs" onClick={() => setAsking(true)}>Ask for another time</Button>
    </div>
  );
  return (
    <div className="flex flex-col gap-2">
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder="Which days and times work better for you?"
        className="w-full rounded-lg border-2 border-slate-100 bg-slate-50 p-2.5 text-xs outline-none focus:border-primary" />
      <div className="flex gap-2">
        <Button type="button" className="h-9 text-xs" loading={pending} disabled={note.trim().length < 3} onClick={() => onAnswer("reschedule_requested", note)}>Send</Button>
        <Button type="button" variant="outline" className="h-9 text-xs" onClick={() => setAsking(false)}>Back</Button>
      </div>
    </div>
  );
}

function Composer({ pending, onSend }: { pending: boolean; onSend: (fd: FormData, reset: () => void) => void }) {
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const reset = () => { setBody(""); setFile(null); if (input.current) input.current.value = ""; };
  return (
    <form className="flex flex-col gap-2 border-t pt-4" onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(); fd.append("body", body); if (file) fd.append("file", file, file.name);
      onSend(fd, reset);
    }}>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={5000} placeholder="Write to the RentCreeb hiring team…"
        className="w-full resize-y rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs outline-none placeholder:text-slate-400 focus:border-primary" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" onClick={() => input.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50"><Paperclip className="size-3.5" />Attach file</button>
          {file && <span className="flex min-w-0 items-center gap-1 text-[11px] text-slate-600"><span className="truncate">{file.name}</span><button type="button" onClick={() => { setFile(null); if (input.current) input.current.value = ""; }} aria-label="Remove file"><X className="size-3.5" /></button></span>}
          <input ref={input} type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            if (f && f.size > 10 * 1024 * 1024) { alert("Files can be up to 10 MB."); e.target.value = ""; return; }
            setFile(f);
          }} />
        </div>
        <Button type="submit" className="h-9 text-xs" loading={pending} disabled={!body.trim() && !file}><Send className="mr-1.5 size-3.5" />Send</Button>
      </div>
    </form>
  );
}

function Withdraw({ pending, onWithdraw }: { pending: boolean; onWithdraw: (reason?: string) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="w-fit text-[11px] font-medium text-red-600 hover:underline">Withdraw my application</button>;
  return (
    <div className="flex flex-col gap-2 md:w-80">
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={1000} placeholder="Reason (optional)" className="w-full rounded-lg border-2 border-slate-100 bg-slate-50 p-2.5 text-xs outline-none focus:border-primary" />
      <div className="flex gap-2">
        <Button type="button" variant="destructive" className="h-9 text-xs" loading={pending} onClick={() => onWithdraw(reason)}>Withdraw</Button>
        <Button type="button" variant="outline" className="h-9 text-xs" onClick={() => setOpen(false)}>Keep it</Button>
      </div>
    </div>
  );
}
