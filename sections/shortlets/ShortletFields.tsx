"use client";

import { cn } from "@/lib/utils";
import { AMENITY_GROUPS, CHECKIN_METHODS, POLICIES } from "@/lib/shortlet";

/** Shortlet settings as the form holds them (money as naira text). Used in Add property and in Hosting. */
export type ShortletForm = {
  weekend: string; weeklyPct: string; monthlyPct: string; cleaning: string; deposit: string; extraGuest: string;
  guestsIncluded: number; maxGuests: number; beds: number; minNights: number; maxNights: number; checkInTime: string; checkOutTime: string;
  checkinMethod: string; checkinInstructions: string; wifi: string; caretakerPhone: string; houseRules: string; amenities: string[];
  policy: string; bookingMode: "instant" | "request"; requestExpiryHours: number;
};
export const SHORTLET_DEFAULTS: ShortletForm = {
  weekend: "", weeklyPct: "", monthlyPct: "", cleaning: "", deposit: "", extraGuest: "", guestsIncluded: 2, maxGuests: 2, beds: 1, minNights: 1, maxNights: 90,
  checkInTime: "14:00", checkOutTime: "12:00", checkinMethod: "meet_greet", checkinInstructions: "", wifi: "", caretakerPhone: "", houseRules: "", amenities: ["Wi-Fi", "Air conditioning", "Electricity backup"],
  policy: "moderate", bookingMode: "request", requestExpiryHours: 24,
};
const naira = (k?: number | null) => (k ? String(Math.round(k / 100)) : "");
const toKobo = (s: string) => Math.round(Number(String(s).replace(/[^\d.]/g, "")) * 100) || 0;

export function shortletFromSettings(s: any | null | undefined): ShortletForm {
  if (!s) return SHORTLET_DEFAULTS;
  return {
    weekend: naira(s.weekend_kobo), weeklyPct: s.weekly_discount_pct ? String(s.weekly_discount_pct) : "", monthlyPct: s.monthly_discount_pct ? String(s.monthly_discount_pct) : "",
    cleaning: naira(s.cleaning_fee_kobo), deposit: naira(s.deposit_kobo), extraGuest: naira(s.extra_guest_fee_kobo), guestsIncluded: s.guests_included, maxGuests: s.max_guests, beds: s.beds,
    minNights: s.min_nights, maxNights: s.max_nights, checkInTime: String(s.check_in_time).slice(0, 5), checkOutTime: String(s.check_out_time).slice(0, 5), checkinMethod: s.checkin_method,
    checkinInstructions: s.checkin_instructions ?? "", wifi: s.wifi_details ?? "", caretakerPhone: s.caretaker_phone ?? "", houseRules: s.house_rules ?? "", amenities: s.amenities ?? [],
    policy: s.cancellation_policy, bookingMode: s.booking_mode, requestExpiryHours: s.request_expiry_hours,
  };
}
export function shortletToApi(f: ShortletForm, nightlyKobo: number) {
  const pctNum = (s: string) => Math.min(80, Math.max(0, Math.round(Number(s) || 0)));
  return {
    nightlyKobo, weekendKobo: toKobo(f.weekend) || null, weeklyDiscountPct: pctNum(f.weeklyPct), monthlyDiscountPct: pctNum(f.monthlyPct),
    cleaningFeeKobo: toKobo(f.cleaning), depositKobo: toKobo(f.deposit), extraGuestFeeKobo: toKobo(f.extraGuest),
    guestsIncluded: f.guestsIncluded, maxGuests: f.maxGuests, beds: f.beds, minNights: f.minNights, maxNights: f.maxNights,
    checkInTime: f.checkInTime, checkOutTime: f.checkOutTime, checkinMethod: f.checkinMethod,
    checkinInstructions: f.checkinInstructions.trim() || null, wifiDetails: f.wifi.trim() || null, caretakerPhone: f.caretakerPhone.trim() || null,
    houseRules: f.houseRules.trim() || null, amenities: f.amenities, cancellationPolicy: f.policy, bookingMode: f.bookingMode, requestExpiryHours: f.requestExpiryHours,
  };
}
export function shortletProblem(f: ShortletForm): string | null {
  if (f.maxGuests < f.guestsIncluded) return "Max guests must be at least the guests included in the price";
  if (f.maxNights < f.minNights) return "Maximum stay must be at least the minimum stay";
  return null;
}

const label = "text-[11px] font-medium text-slate-600";
const input = "h-10 w-full rounded-lg border px-3 text-xs outline-none focus:border-primary";
const h = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

function Money({ l, v, on, ph, hint }: { l: string; v: string; on: (v: string) => void; ph?: string; hint?: string }) {
  return <label className="flex flex-col gap-1"><span className={label}>{l}</span>
    <span className="flex items-center rounded-lg border focus-within:border-primary"><span className="pl-3 text-xs text-muted-foreground">₦</span><input inputMode="numeric" value={v ? Number(v).toLocaleString("en-NG") : ""} onChange={(e) => on(e.target.value.replace(/[^\d]/g, ""))} placeholder={ph} className="h-10 w-full bg-transparent px-2 text-xs outline-none" /></span>
    {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}</label>;
}
function Num({ l, v, on, min = 0, max = 365 }: { l: string; v: number; on: (n: number) => void; min?: number; max?: number }) {
  return <label className="flex flex-col gap-1"><span className={label}>{l}</span><input type="number" min={min} max={max} value={v} onChange={(e) => on(Math.min(max, Math.max(min, Number(e.target.value) || min)))} className={input} /></label>;
}

/** The shortlet section: guests and stay length, fees, booking mode, cancellation policy, check-in, amenities, rules. */
export default function ShortletFields({ value: f, onChange }: { value: ShortletForm; onChange: (f: ShortletForm) => void }) {
  const set = <K extends keyof ShortletForm>(k: K, v: ShortletForm[K]) => onChange({ ...f, [k]: v });
  const card = "flex flex-col gap-4 rounded-2xl border bg-white p-5";
  return (
    <>
      <div className={card}>
        <h3 className={h}>Guests & stay length</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Num l="Guests included in price" v={f.guestsIncluded} min={1} max={50} on={(n) => onChange({ ...f, guestsIncluded: n, maxGuests: Math.max(n, f.maxGuests) })} />
          <Num l="Maximum guests" v={f.maxGuests} min={1} max={50} on={(n) => set("maxGuests", n)} />
          <Num l="Beds" v={f.beds} min={0} max={50} on={(n) => set("beds", n)} />
          <Num l="Minimum nights" v={f.minNights} min={1} on={(n) => set("minNights", n)} />
          <Num l="Maximum nights" v={f.maxNights} min={1} on={(n) => set("maxNights", n)} />
        </div>
      </div>

      <div className={card}>
        <h3 className={h}>Fees & discounts</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Money l="Weekend night price (Fri, Sat)" v={f.weekend} on={(v) => set("weekend", v)} ph="Same as nightly" />
          <Money l="Cleaning fee (per stay)" v={f.cleaning} on={(v) => set("cleaning", v)} ph="e.g. 15,000" />
          <Money l="Extra guest fee (per night)" v={f.extraGuest} on={(v) => set("extraGuest", v)} ph="e.g. 5,000" hint="For each guest above those included" />
          <Money l="Refundable security deposit" v={f.deposit} on={(v) => set("deposit", v)} ph="e.g. 50,000" hint="Held by RentCreeb, returned 48h after check-out" />
          <label className="flex flex-col gap-1"><span className={label}>Weekly discount (7+ nights) %</span><input inputMode="numeric" value={f.weeklyPct} onChange={(e) => set("weeklyPct", e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="e.g. 10" className={input} /></label>
          <label className="flex flex-col gap-1"><span className={label}>Monthly discount (28+ nights) %</span><input inputMode="numeric" value={f.monthlyPct} onChange={(e) => set("monthlyPct", e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="e.g. 25" className={input} /></label>
        </div>
        <p className="text-[10px] text-muted-foreground">Guests see every fee before paying. RentCreeb keeps its booking commission from the stay (your rate is on the Hosting page) and pays you 24 hours after check-in.</p>
      </div>

      <div className={card}>
        <h3 className={h}>Booking & cancellation</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {([["request", "Request to book", "You accept or decline each request before the guest pays."], ["instant", "Instant booking", "Guests pay and are confirmed straight away. Keep your calendar up to date."]] as const).map(([k, t, d]) => (
            <button key={k} type="button" onClick={() => set("bookingMode", k)} className={cn("rounded-xl border p-3 text-left", f.bookingMode === k ? "border-primary bg-primary/5" : "")}>
              <p className="text-xs font-semibold text-slate-800">{t}</p><p className="text-[11px] text-muted-foreground">{d}</p></button>
          ))}
        </div>
        {f.bookingMode === "request" && <label className="flex items-center gap-2 text-xs text-slate-600">Answer requests within
          <select value={f.requestExpiryHours} onChange={(e) => set("requestExpiryHours", Number(e.target.value))} className="rounded-lg border px-2 py-1 outline-none">{[6, 12, 24, 48].map((n) => <option key={n} value={n}>{n} hours</option>)}</select></label>}
        <div className="grid gap-2 sm:grid-cols-2">
          {POLICIES.map(([k, t, d]) => (
            <button key={k} type="button" onClick={() => set("policy", k)} className={cn("rounded-xl border p-3 text-left", f.policy === k ? "border-primary bg-primary/5" : "")}>
              <p className="text-xs font-semibold text-slate-800">{t}</p><p className="text-[11px] text-muted-foreground">{d}</p></button>
          ))}
        </div>
      </div>

      <div className={card}>
        <h3 className={h}>Check-in</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1"><span className={label}>Check-in from</span><input type="time" value={f.checkInTime} onChange={(e) => set("checkInTime", e.target.value)} className={input} /></label>
          <label className="flex flex-col gap-1"><span className={label}>Check-out by</span><input type="time" value={f.checkOutTime} onChange={(e) => set("checkOutTime", e.target.value)} className={input} /></label>
          <label className="flex flex-col gap-1"><span className={label}>How guests get in</span>
            <select value={f.checkinMethod} onChange={(e) => set("checkinMethod", e.target.value)} className={input}>{Object.entries(CHECKIN_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        <p className="rounded-lg bg-slate-50 p-2 text-[10px] text-muted-foreground">🔒 Private: only confirmed guests see these, from 24 hours before check-in. The exact address is hidden until then too.</p>
        <label className="flex flex-col gap-1"><span className={label}>Check-in instructions</span><textarea value={f.checkinInstructions} onChange={(e) => set("checkinInstructions", e.target.value)} maxLength={2000} rows={3} placeholder="Gate, flat number, where the key is, who to call…" className="rounded-lg border p-3 text-xs outline-none focus:border-primary" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1"><span className={label}>Wi-Fi name and password</span><input value={f.wifi} onChange={(e) => set("wifi", e.target.value)} maxLength={300} className={input} /></label>
          <label className="flex flex-col gap-1"><span className={label}>Caretaker phone</span><input value={f.caretakerPhone} onChange={(e) => set("caretakerPhone", e.target.value)} maxLength={30} placeholder="080…" className={input} /></label>
        </div>
      </div>

      <div className={card}>
        <h3 className={h}>What guests get</h3>
        {AMENITY_GROUPS.map(([g, items]) => (
          <div key={g} className="flex flex-col gap-1.5"><p className="text-[11px] font-medium text-slate-600">{g}</p>
            <div className="flex flex-wrap gap-1.5">{items.map((a) => { const on = f.amenities.includes(a); return (
              <button key={a} type="button" onClick={() => set("amenities", on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])} className={cn("rounded-full border px-3 py-1 text-[11px]", on ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}>{a}</button>); })}</div>
          </div>
        ))}
        <label className="flex flex-col gap-1"><span className={label}>House rules</span><textarea value={f.houseRules} onChange={(e) => set("houseRules", e.target.value)} maxLength={3000} rows={3} placeholder="e.g. No parties. No smoking indoors. Quiet hours 10pm–7am. Visitors must be registered." className="rounded-lg border p-3 text-xs outline-none focus:border-primary" /></label>
      </div>
    </>
  );
}
