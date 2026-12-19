"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { useAuth } from "@/hooks/useAuth";
import { bookStay, quoteStay, type Quote } from "@/actions/shortlets";
import { track } from "@/lib/track";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const today = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** Dates + guests → live price breakdown (every fee shown before paying) → instant pay or request to book. */
export default function BookingPanel({ propertyId, nightlyKobo, maxGuests, minNights, instant, bookable, initial }: {
  propertyId: string; nightlyKobo: number; maxGuests: number; minNights: number; instant: boolean; bookable: boolean;
  initial: { checkIn: string; checkOut: string; guests: number };
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { setAlert } = useAlert();
  const [f, setF] = useState(initial);
  const [note, setNote] = useState("");
  const [q, setQ] = useState<{ quote: Quote; available: boolean; unavailableNights: string[] } | null>(null);
  const [qErr, setQErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    setQ(null); setQErr("");
    if (!f.checkIn || !f.checkOut || f.checkOut <= f.checkIn) return;
    const t = setTimeout(async () => {
      const r = await quoteStay({ propertyId, checkIn: f.checkIn, checkOut: f.checkOut, guests: f.guests });
      if (r.success) setQ(r.data); else setQErr(r.message);
    }, 350);
    return () => clearTimeout(t);
  }, [f, propertyId]);

  const book = async () => {
    if (!user) { router.push(`/signin?callbackURL=${encodeURIComponent(`/stays/${propertyId}?checkIn=${f.checkIn}&checkOut=${f.checkOut}&guests=${f.guests}`)}`); return; }
    setBusy(true);
    const r = await bookStay({ propertyId, checkIn: f.checkIn, checkOut: f.checkOut, guests: f.guests, note: note.trim() || undefined });
    setBusy(false);
    if (!r.success) return setAlert(r.code === "VERIFICATION_REQUIRED" ? "Verify your identity (NIN) before booking. Go to Account → Verification." : r.message, "error");
    track(r.data.payUrl ? "checkout_started" : "shortlet_request_sent", { label: "shortlet" });
    if (r.data.payUrl) { window.location.href = r.data.payUrl; return; }
    setSent(r.data.booking.code);
  };

  if (sent) return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border bg-white p-6 text-center">
      <CheckCircle2 className="size-10 text-emerald-600" />
      <p className="text-sm font-semibold text-slate-800">Request sent ({sent})</p>
      <p className="text-xs text-muted-foreground">The host will accept or decline soon. You&apos;ll only pay once they accept. Track it in My stays.</p>
      <Button className="mt-2 h-10 w-full text-xs" onClick={() => router.push("/dashboard/engagement/stays")}>Go to My stays</Button>
    </div>
  );

  const quoteRow = (label: string, v: number, minus = false) => v ? <div className="flex justify-between text-xs text-slate-600"><span>{label}</span><span>{minus ? "−" : ""}{naira(v)}</span></div> : null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-white p-5 shadow-sm">
      <p className="text-lg font-bold text-slate-800">{naira(nightlyKobo)} <span className="text-xs font-normal text-muted-foreground">/ night</span></p>
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border">
        <label className="flex flex-col border-r p-2"><span className="text-[10px] font-semibold uppercase text-muted-foreground">Check-in</span>
          <input type="date" min={today()} value={f.checkIn} onChange={(e) => setF({ ...f, checkIn: e.target.value, checkOut: f.checkOut > e.target.value ? f.checkOut : addDays(e.target.value, Math.max(1, minNights)) })} className="text-xs outline-none" /></label>
        <label className="flex flex-col p-2"><span className="text-[10px] font-semibold uppercase text-muted-foreground">Check-out</span>
          <input type="date" min={f.checkIn ? addDays(f.checkIn, 1) : today()} value={f.checkOut} onChange={(e) => setF({ ...f, checkOut: e.target.value })} className="text-xs outline-none" /></label>
        <label className="col-span-2 flex flex-col border-t p-2"><span className="text-[10px] font-semibold uppercase text-muted-foreground">Guests</span>
          <select value={f.guests} onChange={(e) => setF({ ...f, guests: Number(e.target.value) })} className="text-xs outline-none">
            {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} guest{n > 1 ? "s" : ""}</option>)}
          </select></label>
      </div>
      {minNights > 1 && <p className="text-[11px] text-muted-foreground">Minimum stay: {minNights} nights</p>}

      {qErr && <p className="flex gap-1.5 rounded-lg bg-red-50 p-2 text-[11px] text-red-700"><AlertCircle className="size-3.5 shrink-0" />{qErr}</p>}
      {q && !q.available && <p className="flex gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800"><AlertCircle className="size-3.5 shrink-0" />Not available on {q.unavailableNights.slice(0, 3).join(", ")}{q.unavailableNights.length > 3 ? "…" : ""}. Try other dates.</p>}
      {q && q.available && (
        <div className="flex flex-col gap-1.5 border-t pt-3">
          {quoteRow(`${q.quote.nights} night${q.quote.nights > 1 ? "s" : ""}`, q.quote.accommodationBeforeDiscountKobo)}
          {quoteRow(`${q.quote.discountPct}% ${q.quote.nights >= 28 ? "monthly" : "weekly"} discount`, q.quote.discountKobo, true)}
          {quoteRow("Extra guests", q.quote.extraGuestKobo)}
          {quoteRow("Cleaning fee", q.quote.cleaningKobo)}
          {quoteRow("RentCreeb service fee", q.quote.serviceFeeKobo)}
          {quoteRow("Refundable security deposit", q.quote.depositKobo)}
          <div className="mt-1 flex justify-between border-t pt-2 text-sm font-semibold text-slate-800"><span>Total</span><span>{naira(q.quote.totalKobo)}</span></div>
          <p className="text-[10px] text-muted-foreground">{q.quote.policy.name} cancellation: {q.quote.policy.summary}</p>
        </div>
      )}
      {!instant && <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder="Message to the host (optional): who's coming and why" className="rounded-xl border p-2 text-xs outline-none focus:border-primary" />}
      <Button className="h-11 text-xs" disabled={!bookable || !q?.available} loading={busy} onClick={book}>
        {instant ? <><Zap className="mr-1 size-3.5" />Book and pay</> : "Request to book"}
      </Button>
      <p className="text-center text-[10px] text-muted-foreground">
        {!bookable ? "This place isn't taking bookings yet." : instant ? "Your dates are held for 20 minutes while you pay." : "You won't be charged until the host accepts."}
      </p>
    </div>
  );
}
