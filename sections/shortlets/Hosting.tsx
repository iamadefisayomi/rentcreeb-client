"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CalendarDays, Check, ChevronLeft, ChevronRight, Home, MessageSquare, Pencil, PlusCircle, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { acceptStay, cancelStay, claimDeposit, declineStay, getHostCalendar, saveHostCalendar, saveShortletSettings, type StayBooking } from "@/actions/shortlets";
import ShortletFields, { shortletFromSettings, shortletProblem, shortletToApi, type ShortletForm } from "./ShortletFields";
import { StatusPill, fmtDay, naira } from "./MyStays";
import PromoteButton from "@/sections/promotions/PromoteDialog";
import CdnImg from "@/components/CdnImg";

const todayLagos = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
const settingsOf = (l: any) => (Array.isArray(l.shortlet_settings) ? l.shortlet_settings[0] : l.shortlet_settings) ?? null;
const cover = (l: any) => [...(l.property_media ?? [])].sort((a: any, b: any) => a.position - b.position).find((m: any) => m.media_type !== "video")?.url ?? null;

/** Host: requests to answer, upcoming guests, listings (settings + calendar) and payouts. */
export default function Hosting({ listings, payoutAccount, bookings, summary, error }: { listings: any[]; payoutAccount: boolean; bookings: StayBooking[]; summary: any; error: string | null }) {
  const router = useRouter();
  const { setAlert } = useAlert();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<"requests" | "upcoming" | "past">("requests");
  const [editing, setEditing] = useState<any>(null);
  const [cal, setCal] = useState<any>(null);
  const [claim, setClaim] = useState<StayBooking | null>(null);
  const today = todayLagos();

  const requests = bookings.filter((b) => b.status === "pending_host" || b.status === "awaiting_payment");
  const upcoming = bookings.filter((b) => b.status === "confirmed").sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const past = bookings.filter((b) => !["pending_host", "awaiting_payment", "confirmed"].includes(b.status)).sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  const shown = tab === "requests" ? requests : tab === "upcoming" ? upcoming : past;

  const act = (fn: () => Promise<{ success: boolean; message?: string }>) => start(async () => {
    const r = await fn(); setAlert(r.message ?? (r.success ? "Done" : "Something went wrong"), r.success ? "success" : "error"); if (r.success) router.refresh();
  });

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="text-2xl font-semibold text-slate-800">Hosting</h1><p className="text-xs text-muted-foreground">Shortlet requests, guests, calendar and payouts.</p></div>
        <Button asChild className="h-9 text-xs"><Link href="/dashboard/tools/add-new"><PlusCircle className="mr-1 size-3.5" />List a shortlet</Link></Button>
      </div>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {!payoutAccount && (
        <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><AlertCircle className="size-4 shrink-0" />
          <span>Add a payout bank account in the RentCreeb app (Wallet → Withdraw) before guests can book. Your shortlets stay hidden from search until then.</span></p>
      )}

      {summary && (summary.commissionLabel || summary.commissionPct != null) && (
        <Link href="/dashboard/tools/plan?audience=host" className="flex items-center justify-between gap-3 rounded-xl bg-primary/5 p-3 text-xs hover:bg-primary/10">
          <span><b className="text-slate-800">Your booking commission: {summary.commissionLabel ?? `${summary.commissionPct}%`}</b> <span className="text-muted-foreground">· {(summary.commissionLabel ? summary.planHint?.replace(/^L/, "l") : lowerHint(summary)) ?? "from your host plan"}</span></span>
          <span className="font-medium text-primary">Host plans ›</span>
        </Link>
      )}
      {summary && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["Requests", String(summary.pendingRequests)], ["Upcoming check-ins", String(summary.upcomingCheckIns)], ["Earned this month", naira(summary.monthRevenueKobo)], ["Pending payout", naira(summary.pendingPayoutKobo)]].map(([l, v]) => (
            <div key={l} className="rounded-2xl border bg-white p-4"><p className="text-[11px] text-muted-foreground">{l}</p><p className="text-lg font-semibold text-slate-800">{v}</p></div>
          ))}
        </div>
      )}

      {/* Bookings */}
      <section className="flex flex-col gap-3 rounded-2xl border bg-white p-4">
        <div className="flex gap-1.5">
          {([["requests", `Requests (${requests.length})`], ["upcoming", `Upcoming (${upcoming.length})`], ["past", "Past"]] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={cn("rounded-full px-3 py-1.5 text-[11px] font-medium", tab === k ? "bg-primary text-white" : "bg-slate-100 text-slate-600")}>{l}</button>
          ))}
        </div>
        {!shown.length && <p className="py-6 text-center text-xs text-muted-foreground">Nothing here yet.</p>}
        <ul className="flex flex-col divide-y">
          {shown.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-xs font-semibold text-slate-800">{b.guestName} <StatusPill status={b.status} /></p>
                <p className="text-[11px] text-muted-foreground">{b.title} · {fmtDay(b.checkIn)} → {fmtDay(b.checkOut)} · {b.nights} night{b.nights > 1 ? "s" : ""} · {b.guests} guest{b.guests > 1 ? "s" : ""} · {b.code}</p>
                {b.note && <p className="mt-1 text-[11px] italic text-slate-600">“{b.note}”</p>}
                <p className="text-[11px] text-slate-700">You receive <b>{naira(b.hostPayoutKobo)}</b>{b.status === "confirmed" ? " · paid 24h after check-in" : ""}{b.payoutStatus === "paid" ? " · paid out" : b.payoutStatus === "on_hold" ? " · on hold (problem reported)" : ""}</p>
                {b.status === "pending_host" && b.requestExpiresAt && <p className="text-[10px] text-amber-700">Answer by {new Date(b.requestExpiresAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</p>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {b.status === "pending_host" && <>
                  <Button className="h-8 text-[11px]" loading={pending} onClick={() => act(() => acceptStay(b.id))}><Check className="mr-1 size-3.5" />Accept</Button>
                  <Button variant="outline" className="h-8 text-[11px]" disabled={pending} onClick={() => { const reason = window.prompt("Reason for declining (optional)") ?? undefined; act(() => declineStay(b.id, reason || undefined)); }}><X className="mr-1 size-3.5" />Decline</Button>
                </>}
                {b.conversationId && <Button asChild variant="outline" className="h-8 text-[11px]"><Link href={`/dashboard/engagement/message/${b.conversationId}`}><MessageSquare className="mr-1 size-3.5" />Message</Link></Button>}
                {b.status === "confirmed" && b.checkinStatus === "not_checked_in" && b.checkIn > today && (
                  <Button variant="ghost" className="h-8 text-[11px] text-red-600" disabled={pending} onClick={() => { if (window.confirm("Cancel this confirmed booking? The guest gets a full refund, and host cancellations affect your listing.")) act(() => cancelStay(b.id, "Cancelled by host")); }}>Cancel</Button>
                )}
                {b.depositStatus === "held" && b.status === "completed" && <Button variant="outline" className="h-8 text-[11px]" onClick={() => setClaim(b)}><ShieldAlert className="mr-1 size-3.5" />Claim deposit</Button>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Listings */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-slate-700">Your shortlets</h2>
        {!listings.length && <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-white p-8 text-center"><Home className="size-7 text-slate-300" /><p className="text-xs text-muted-foreground">Add a property and choose <b>Short let</b> to start hosting.</p></div>}
        <ul className="grid gap-3 md:grid-cols-2">
          {listings.map((l) => {
            const st = settingsOf(l);
            return (
              <li key={l.id} className="flex gap-3 rounded-2xl border bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {cover(l) ? <CdnImg w={80} src={cover(l)} alt="" className="size-20 shrink-0 rounded-xl object-cover" /> : <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-slate-100"><Home className="size-6 text-slate-300" /></span>}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{l.title}</p>
                  <p className="text-[11px] text-muted-foreground">{l.status === "approved" ? "Live" : l.status === "pending" ? "Under review" : l.status}{st ? ` · ${naira(Number(st.nightly_kobo))}/night · ${st.booking_mode === "instant" ? "Instant" : "Request"} booking` : " · booking not set up"}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    <Button variant={st ? "outline" : "default"} className="h-8 text-[11px]" onClick={() => setEditing(l)}><Pencil className="mr-1 size-3.5" />{st ? "Booking settings" : "Set up booking"}</Button>
                    {st && <Button variant="outline" className="h-8 text-[11px]" onClick={() => setCal(l)}><CalendarDays className="mr-1 size-3.5" />Calendar</Button>}
                    {st && l.status === "approved" && <PromoteButton target="listing" targetId={l.id} title={l.title} area={l.area} />}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {editing && <SettingsDialog listing={editing} onClose={(saved) => { setEditing(null); if (saved) router.refresh(); }} />}
      {cal && <CalendarDialog listing={cal} onClose={() => setCal(null)} />}
      {claim && <ClaimDialog b={claim} onClose={() => { setClaim(null); router.refresh(); }} />}
    </div>
  );
}

function SettingsDialog({ listing, onClose }: { listing: any; onClose: (saved: boolean) => void }) {
  const { setAlert } = useAlert();
  const st = settingsOf(listing);
  const [f, setF] = useState<ShortletForm>(shortletFromSettings(st));
  const [nightly, setNightly] = useState(st ? String(Math.round(Number(st.nightly_kobo) / 100)) : listing.price_period === "night" && listing.price_kobo ? String(Math.round(Number(listing.price_kobo) / 100)) : "");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const n = Math.round(Number(nightly) * 100);
    const p = !n ? "Enter the price per night" : shortletProblem(f);
    if (p) return setAlert(p, "error");
    setBusy(true);
    const r = await saveShortletSettings(listing.id, shortletToApi(f, n));
    setBusy(false);
    if (!r.success) return setAlert(r.message, "error");
    setAlert("Booking settings saved", "success"); onClose(true);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose(false)}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto bg-slate-50">
        <DialogHeader><DialogTitle className="text-base">Booking settings · {listing.title}</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 rounded-2xl border bg-white p-5"><span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Price per night</span>
            <span className="flex items-center rounded-lg border focus-within:border-primary"><span className="pl-3 text-xs text-muted-foreground">₦</span>
              <input inputMode="numeric" value={nightly ? Number(nightly).toLocaleString("en-NG") : ""} onChange={(e) => setNightly(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 80,000" className="h-10 w-full bg-transparent px-2 text-xs outline-none" /></span></label>
          <ShortletFields value={f} onChange={setF} />
          <Button className="h-11 text-xs" loading={busy} onClick={save}>Save settings</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Month calendar: tap nights to select, then block / open them or set a special price. Booked nights are locked. */
function CalendarDialog({ listing, onClose }: { listing: any; onClose: () => void }) {
  const { setAlert } = useAlert();
  const [month, setMonth] = useState(() => todayLagos().slice(0, 7));
  const [days, setDays] = useState<any[] | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const from = `${month}-01`;
  const to = useMemo(() => { const d = new Date(`${from}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 10); }, [from]);
  const load = () => getHostCalendar(listing.id, from, to).then((r) => (r.success ? setDays(r.data.days) : setAlert(r.message, "error")));
  useEffect(() => { setDays(null); setSel(new Set()); load(); }, [month]); // eslint-disable-line react-hooks/exhaustive-deps
  const shift = (n: number) => { const d = new Date(`${from}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); setMonth(d.toISOString().slice(0, 7)); };
  const lead = new Date(`${from}T12:00:00Z`).getUTCDay();
  const today = todayLagos();
  const apply = async (available: boolean, withPrice = false) => {
    if (!sel.size) return;
    const kobo = withPrice ? Math.round(Number(price) * 100) || null : null;
    setBusy(true);
    const r = await saveHostCalendar(listing.id, [...sel].map((date) => ({ date, available, priceKobo: withPrice ? kobo : null })));
    setBusy(false);
    setAlert(r.message ?? (r.success ? "Saved" : "Could not save"), r.success ? "success" : "error");
    if (r.success) { setSel(new Set()); setPrice(""); load(); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="text-base">Calendar · {listing.title}</DialogTitle></DialogHeader>
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => shift(-1)}><ChevronLeft className="size-4" /></Button>
          <p className="text-sm font-semibold">{new Date(`${from}T12:00:00Z`).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}</p>
          <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => shift(1)}><ChevronRight className="size-4" /></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted-foreground">{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
          {(days ?? []).map((d) => {
            const pastDay = d.date < today, booked = d.status === "booked", on = sel.has(d.date);
            return (
              <button key={d.date} type="button" disabled={pastDay || booked} title={booked ? `Booked (${d.booking?.code})` : d.note ?? undefined}
                onClick={() => setSel((s) => { const n = new Set(s); n.has(d.date) ? n.delete(d.date) : n.add(d.date); return n; })}
                className={cn("flex aspect-square flex-col items-center justify-center rounded-lg border text-[11px]", pastDay && "opacity-30",
                  booked ? "border-primary/30 bg-primary/10 text-primary" : d.status === "blocked" ? "bg-slate-200 text-slate-500 line-through" : "bg-white", on && "ring-2 ring-primary")}>
                <span className="font-medium">{Number(d.date.slice(8))}</span>
                <span className="text-[8px]">{booked ? "booked" : `${Math.round(d.priceKobo / 100_000)}k`}</span>
              </button>
            );
          })}
          {!days && <p className="col-span-7 py-8 text-center text-xs text-muted-foreground">Loading…</p>}
        </div>
        <p className="text-[10px] text-muted-foreground">Tap nights to select them. Booked nights can&apos;t be changed; grey nights are blocked.</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="outline" className="h-8 text-[11px]" disabled={!sel.size} loading={busy} onClick={() => apply(false)}>Block {sel.size || ""}</Button>
          <Button variant="outline" className="h-8 text-[11px]" disabled={!sel.size} loading={busy} onClick={() => apply(true)}>Open (normal price)</Button>
          <span className="flex items-center rounded-lg border"><span className="pl-2 text-[11px] text-muted-foreground">₦</span><input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} placeholder="Special price" className="h-8 w-24 bg-transparent px-1 text-[11px] outline-none" /></span>
          <Button className="h-8 text-[11px]" disabled={!sel.size || !price} loading={busy} onClick={() => apply(true, true)}>Set price</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ClaimDialog({ b, onClose }: { b: StayBooking; onClose: () => void }) {
  const { setAlert } = useAlert();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const max = b.pricing?.depositKobo ?? 0;
  const send = async () => {
    const k = Math.round(Number(amount) * 100);
    if (!k || k > max) return setAlert(`Enter an amount up to ${naira(max)}`, "error");
    setBusy(true); const r = await claimDeposit(b.id, k, reason.trim()); setBusy(false);
    setAlert(r.message ?? (r.success ? "Sent" : "Could not send"), r.success ? "success" : "error"); if (r.success) onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="text-base">Claim on deposit · {b.code}</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">The deposit ({naira(max)}) is held by RentCreeb. The guest is asked for their side before anything is decided. Add photos in the booking chat.</p>
        <span className="flex items-center rounded-lg border"><span className="pl-3 text-xs text-muted-foreground">₦</span><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder="Amount" className="h-10 w-full bg-transparent px-2 text-xs outline-none" /></span>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={2000} rows={4} placeholder="What was damaged or missing?" className="rounded-lg border p-2 text-xs outline-none" />
        <Button className="h-10 text-xs" disabled={reason.trim().length < 10} loading={busy} onClick={send}>Send claim</Button>
      </DialogContent>
    </Dialog>
  );
}

/** "lower it to 8% or 4% with a host plan" from the host plans' real rates (older servers: the launch wording). */
function lowerHint(s: { commissionPct?: number; lowerWithPlanPcts?: number[] }): string | null {
  const l = s.lowerWithPlanPcts;
  if (!l) return (s.commissionPct ?? 0) >= 12 ? "lower it to 8% or 5% with a host plan" : null;
  if (!l.length) return null;
  return `lower it to ${l[0]}%${l.length > 1 ? ` or ${l[l.length - 1]}%` : ""} with a host plan`;
}
