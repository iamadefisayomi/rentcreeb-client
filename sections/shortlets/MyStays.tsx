"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, BedDouble, CalendarDays, Home, KeyRound, LogIn, LogOut, MessageSquare, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { ISSUES, STAY_STATUS } from "@/lib/shortlet";
import { cancelStay, checkInStay, checkOutStay, getStay, payStay, reportStayProblem, reviewStay, type StayBooking } from "@/actions/shortlets";
import CdnImg from "@/components/CdnImg";

export const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
export const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" });
const todayLagos = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10);

export function StatusPill({ status }: { status: string }) {
  const [label, cls] = STAY_STATUS[status] ?? [status, "bg-slate-100 text-slate-600"];
  return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", cls)}>{label}</span>;
}

/** Guest view: upcoming / past stays, payment, check-in details, cancel, check-in/out, report, review. */
export default function MyStays({ stays, error, justPaid }: { stays: StayBooking[]; error: string | null; justPaid: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (justPaid) { const t = setTimeout(() => router.refresh(), 4000); return () => clearTimeout(t); } }, [justPaid, router]);
  const today = todayLagos();
  const live = ["pending_host", "awaiting_payment", "confirmed"];
  const upcoming = stays.filter((s) => live.includes(s.status) && s.checkOut >= today).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const past = stays.filter((s) => !upcoming.includes(s));

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="text-2xl font-semibold text-slate-800">My stays</h1><p className="text-xs text-muted-foreground">Your shortlet bookings, check-in details and receipts.</p></div>
        <Button asChild variant="outline" className="h-9 text-xs"><Link href="/stays">Find a place to stay</Link></Button>
      </div>
      {justPaid && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Payment received. Your booking is confirmed as soon as Paystack tells us (usually seconds). You&apos;ll get a notification.</p>}
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {!error && !stays.length && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-white p-10 text-center">
          <BedDouble className="size-7 text-slate-300" /><p className="text-sm font-medium text-slate-700">No stays yet</p>
          <p className="text-xs text-muted-foreground">Book a furnished place for a night, a week or a month.</p>
        </div>
      )}
      {upcoming.length > 0 && <Section title="Upcoming" stays={upcoming} onOpen={setOpen} />}
      {past.length > 0 && <Section title="Past and cancelled" stays={past} onOpen={setOpen} />}
      {open && <StayDialog id={open} onClose={() => { setOpen(null); router.refresh(); }} />}
    </div>
  );
}

function Section({ title, stays, onOpen }: { title: string; stays: StayBooking[]; onOpen: (id: string) => void }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {stays.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => onOpen(s.id)} className="flex w-full gap-3 rounded-2xl border bg-white p-3 text-left transition-shadow hover:shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.cover ? <CdnImg w={80} src={s.cover} alt="" className="size-20 shrink-0 rounded-xl object-cover" /> : <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-slate-100"><Home className="size-6 text-slate-300" /></span>}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-start justify-between gap-2"><p className="truncate text-sm font-semibold text-slate-800">{s.title ?? "Stay"}</p><StatusPill status={s.status} /></div>
                <p className="truncate text-[11px] text-muted-foreground">{s.area}</p>
                <p className="flex items-center gap-1 text-[11px] text-slate-600"><CalendarDays className="size-3" />{fmtDay(s.checkIn)} → {fmtDay(s.checkOut)} · {s.nights} night{s.nights > 1 ? "s" : ""}</p>
                <p className="mt-auto text-xs font-semibold text-slate-800">{naira(s.totalKobo)} <span className="font-normal text-muted-foreground">· {s.code}</span></p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StayDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { setAlert } = useAlert();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"" | "cancel" | "report" | "review">("");
  const load = () => getStay(id).then((r) => (r.success ? setD(r.data) : setErr(r.message)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = (fn: () => Promise<{ success: boolean; message?: string }>) => start(async () => {
    const r = await fn();
    setAlert(r.message ?? (r.success ? "Done" : "Something went wrong"), r.success ? "success" : "error");
    if (r.success) { setMode(""); await load(); }
  });
  const pay = () => start(async () => { const r = await payStay(id); if (r.success) window.location.href = r.data.payUrl; else setAlert(r.message, "error"); });

  const b: StayBooking | undefined = d?.booking;
  const today = todayLagos();
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader><DialogTitle className="text-base">{b ? `${b.title ?? "Stay"} · ${b.code}` : "Booking"}</DialogTitle></DialogHeader>
        {err && <p className="text-xs text-red-600">{err}</p>}
        {!d && !err && <p className="text-xs text-muted-foreground">Loading…</p>}
        {b && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="flex items-center justify-between"><StatusPill status={b.status} /><span className="text-muted-foreground">{b.guests} guest{b.guests > 1 ? "s" : ""}</span></div>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
              <div><p className="text-[10px] uppercase text-muted-foreground">Check-in</p><p className="font-medium">{fmtDay(b.checkIn)}, from {b.policy?.checkInTime}</p></div>
              <div><p className="text-[10px] uppercase text-muted-foreground">Check-out</p><p className="font-medium">{fmtDay(b.checkOut)}, by {b.policy?.checkOutTime}</p></div>
            </div>

            {b.status === "pending_host" && <p className="rounded-lg bg-amber-50 p-2 text-amber-800">Waiting for the host to accept{b.requestExpiresAt ? ` (by ${new Date(b.requestExpiresAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })})` : ""}. You haven&apos;t been charged.</p>}
            {b.status === "awaiting_payment" && (
              <div className="flex flex-col gap-2 rounded-lg bg-amber-50 p-3 text-amber-900">
                <p>Pay {naira(b.totalKobo)} to confirm{b.holdExpiresAt ? ` before ${new Date(b.holdExpiresAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}` : ""}, or the dates are released.</p>
                <Button className="h-9 text-xs" loading={pending} onClick={pay}>Pay now</Button>
              </div>
            )}

            {/* Check-in details: unlocked 24h before arrival */}
            {b.status === "confirmed" && (d.checkIn ? (
              <div className="flex flex-col gap-1.5 rounded-xl border border-primary/20 bg-primary/5 p-3">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800"><KeyRound className="size-4 text-primary" />Check-in details</p>
                {d.property?.address && <p><b>Address:</b> {d.property.address}</p>}
                {d.checkIn.instructions && <p className="whitespace-pre-line"><b>How to get in:</b> {d.checkIn.instructions}</p>}
                {d.checkIn.wifi && <p><b>Wi-Fi:</b> {d.checkIn.wifi}</p>}
                {(d.checkIn.caretakerPhone || d.host?.phone) && <p><b>Contact:</b> {d.checkIn.caretakerPhone ?? d.host.phone}</p>}
                {d.checkIn.houseRules && <p className="whitespace-pre-line text-muted-foreground"><b>House rules:</b> {d.checkIn.houseRules}</p>}
              </div>
            ) : <p className="rounded-lg bg-slate-50 p-2 text-muted-foreground">The exact address and check-in instructions appear here from {new Date(d.checkInUnlocksAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}.</p>)}

            {/* Price */}
            <div className="flex flex-col gap-1 border-t pt-3">
              {b.pricing && [["Stay", b.pricing.accommodationKobo], ["Extra guests", b.pricing.extraGuestKobo], ["Cleaning", b.pricing.cleaningKobo], ["Service fee", b.pricing.serviceFeeKobo], ["Refundable deposit", b.pricing.depositKobo]]
                .filter(([, v]) => Number(v) > 0).map(([l, v]) => <div key={l as string} className="flex justify-between text-slate-600"><span>{l}</span><span>{naira(Number(v))}</span></div>)}
              <div className="flex justify-between font-semibold text-slate-800"><span>Total</span><span>{naira(b.totalKobo)}</span></div>
              {b.refundKobo > 0 && <div className="flex justify-between text-emerald-700"><span>Refund ({b.refundStatus})</span><span>{naira(b.refundKobo)}</span></div>}
              <p className="text-[10px] text-muted-foreground">{b.policy?.name} cancellation: {b.policy?.summary}</p>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2">
              {b.conversationId && <Button asChild variant="outline" className="h-9 text-xs"><Link href={`/dashboard/engagement/message/${b.conversationId}`}><MessageSquare className="mr-1 size-3.5" />Message host</Link></Button>}
              {b.status === "confirmed" && b.checkinStatus === "not_checked_in" && b.checkIn <= today && <Button className="h-9 text-xs" loading={pending} onClick={() => run(() => checkInStay(id))}><LogIn className="mr-1 size-3.5" />I&apos;ve arrived</Button>}
              {b.status === "confirmed" && b.checkinStatus === "checked_in" && <Button variant="outline" className="h-9 text-xs" loading={pending} onClick={() => run(() => checkOutStay(id))}><LogOut className="mr-1 size-3.5" />Check out</Button>}
              {b.status === "confirmed" && <Button variant="outline" className="h-9 text-xs" onClick={() => setMode("report")}><AlertTriangle className="mr-1 size-3.5" />Report a problem</Button>}
              {b.status === "completed" && !d.review && <Button className="h-9 text-xs" onClick={() => setMode("review")}><Star className="mr-1 size-3.5" />Review your stay</Button>}
              {d.cancelPreview && b.checkinStatus === "not_checked_in" && <Button variant="ghost" className="h-9 text-xs text-red-600" onClick={() => setMode("cancel")}><X className="mr-1 size-3.5" />Cancel booking</Button>}
            </div>

            {mode === "cancel" && d.cancelPreview && <CancelBox p={d.cancelPreview} paid={b.paymentStatus === "paid"} pending={pending} onConfirm={(reason) => run(() => cancelStay(id, reason))} onBack={() => setMode("")} />}
            {mode === "report" && <ReportBox pending={pending} onSend={(issue, msg) => run(() => reportStayProblem(id, issue, msg))} onBack={() => setMode("")} />}
            {mode === "review" && <ReviewBox pending={pending} onSend={(v) => run(() => reviewStay(id, v))} onBack={() => setMode("")} />}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CancelBox({ p, paid, pending, onConfirm, onBack }: { p: any; paid: boolean; pending: boolean; onConfirm: (reason?: string) => void; onBack: () => void }) {
  const [reason, setReason] = useState("");
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50/50 p-3">
      <p className="font-semibold text-slate-800">Cancel this booking?</p>
      {paid ? <p>You&apos;ll get <b>{naira(p.refundKobo)}</b> back to your card or bank (5–10 working days). {p.note}</p> : <p>You haven&apos;t paid, so nothing is charged.</p>}
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={2} placeholder="Reason (optional)" className="rounded-lg border bg-white p-2 outline-none" />
      <div className="flex gap-2"><Button variant="destructive" className="h-9 text-xs" loading={pending} onClick={() => onConfirm(reason.trim() || undefined)}>Yes, cancel</Button><Button variant="ghost" className="h-9 text-xs" onClick={onBack}>Keep booking</Button></div>
    </div>
  );
}
function ReportBox({ pending, onSend, onBack }: { pending: boolean; onSend: (issue: string, msg: string) => void; onBack: () => void }) {
  const [issue, setIssue] = useState("no_access");
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-col gap-2 rounded-xl border p-3">
      <p className="font-semibold text-slate-800">What&apos;s wrong?</p>
      <select value={issue} onChange={(e) => setIssue(e.target.value)} className="rounded-lg border p-2 outline-none">{ISSUES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      {issue === "safety" && <p className="rounded-lg bg-red-50 p-2 text-red-700">If anyone is in danger, call 112 first.</p>}
      <textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} rows={3} placeholder="Tell us what happened" className="rounded-lg border p-2 outline-none" />
      <p className="text-[10px] text-muted-foreground">The host&apos;s payout is paused until RentCreeb Support looks at your report.</p>
      <div className="flex gap-2"><Button className="h-9 text-xs" disabled={msg.trim().length < 5} loading={pending} onClick={() => onSend(issue, msg.trim())}>Send report</Button><Button variant="ghost" className="h-9 text-xs" onClick={onBack}>Back</Button></div>
    </div>
  );
}
function ReviewBox({ pending, onSend, onBack }: { pending: boolean; onSend: (v: Record<string, unknown>) => void; onBack: () => void }) {
  const cats = [["cleanliness", "Cleanliness"], ["accuracy", "Accuracy"], ["communication", "Communication"], ["location", "Location"], ["checkin", "Check-in"], ["value", "Value"]] as const;
  const [v, setV] = useState<Record<string, number>>({ rating: 5 });
  const [comment, setComment] = useState("");
  const stars = (k: string) => <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setV({ ...v, [k]: n })}><Star className={cn("size-4", (v[k] ?? 0) >= n ? "fill-amber-400 text-amber-400" : "text-slate-300")} /></button>)}</span>;
  return (
    <div className="flex flex-col gap-2 rounded-xl border p-3">
      <div className="flex items-center justify-between font-semibold text-slate-800">Overall {stars("rating")}</div>
      {cats.map(([k, l]) => <div key={k} className="flex items-center justify-between text-slate-600">{l} {stars(k)}</div>)}
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} rows={3} placeholder="How was your stay?" className="rounded-lg border p-2 outline-none" />
      <div className="flex gap-2"><Button className="h-9 text-xs" loading={pending} onClick={() => onSend({ ...v, comment: comment.trim() || undefined })}>Post review</Button><Button variant="ghost" className="h-9 text-xs" onClick={onBack}>Back</Button></div>
    </div>
  );
}
