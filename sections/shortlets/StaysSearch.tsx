"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, CalendarDays, Home, MapPin, Search, Star, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ShortletCard } from "@/actions/shortlets";
import CdnImg from "@/components/CdnImg";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const today = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const nights = (a?: string, b?: string) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : 0);
const POPULAR = ["Lekki Phase 1", "Victoria Island", "Ikoyi", "Ikeja GRA", "Wuse 2, Abuja", "Port Harcourt"];

type Params = Record<string, string | undefined>;

/** Shortlet search: where, when, how many, then results with nightly prices (same data as the app). */
export default function StaysSearch({ params, results, error }: { params: Params; results: { shortlets: ShortletCard[]; total: number; hasMore: boolean }; error: string | null }) {
  const router = useRouter();
  const [f, setF] = useState({ q: params.q ?? "", checkIn: params.checkIn ?? "", checkOut: params.checkOut ?? "", guests: params.guests ?? "2" });
  const go = (extra: Params = {}) => {
    const next: Params = { ...params, ...f, ...extra, page: extra.page };
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]).toString();
    router.push(`/stays${qs ? `?${qs}` : ""}`);
  };
  const n = nights(params.checkIn, params.checkOut);
  const stayQs = new URLSearchParams(Object.entries({ checkIn: params.checkIn, checkOut: params.checkOut, guests: params.guests }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="flex w-full flex-col">
      {/* Hero + search */}
      <section className="bg-gradient-to-b from-primary/10 to-slate-50 px-3 pb-8 pt-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-5">
          <div className="flex flex-col gap-1 text-center">
            <h1 className="text-2xl font-semibold text-slate-800 md:text-3xl">Find a place to stay</h1>
            <p className="text-xs text-muted-foreground">Furnished apartments, studios and homes for a few nights, weeks or months. See the full price before you book.</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); go(); }} className="grid gap-2 rounded-2xl border bg-white p-3 shadow-sm md:grid-cols-[1.6fr_1fr_1fr_0.7fr_auto]">
            <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3"><MapPin className="size-4 shrink-0 text-primary" />
              <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Where are you staying?" aria-label="Location" className="h-11 w-full bg-transparent text-xs outline-none" /></label>
            <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3"><CalendarDays className="size-4 shrink-0 text-primary" />
              <input type="date" min={today()} value={f.checkIn} onChange={(e) => setF({ ...f, checkIn: e.target.value, checkOut: f.checkOut && f.checkOut > e.target.value ? f.checkOut : addDays(e.target.value, 1) })} aria-label="Check-in" className="h-11 w-full bg-transparent text-xs outline-none" /></label>
            <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3"><CalendarDays className="size-4 shrink-0 text-primary" />
              <input type="date" min={f.checkIn ? addDays(f.checkIn, 1) : today()} value={f.checkOut} onChange={(e) => setF({ ...f, checkOut: e.target.value })} aria-label="Check-out" className="h-11 w-full bg-transparent text-xs outline-none" /></label>
            <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3"><Users className="size-4 shrink-0 text-primary" />
              <input type="number" min={1} max={20} value={f.guests} onChange={(e) => setF({ ...f, guests: e.target.value })} aria-label="Guests" className="h-11 w-full bg-transparent text-xs outline-none" /></label>
            <Button type="submit" className="h-11 text-xs"><Search className="mr-1 size-4" />Search</Button>
          </form>
          <div className="flex flex-wrap justify-center gap-1.5">
            {POPULAR.map((p) => <button key={p} type="button" onClick={() => go({ q: p })} className="rounded-full border bg-white px-3 py-1 text-[11px] text-slate-600 hover:border-primary hover:text-primary">{p}</button>)}
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-3 py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{results.total} place{results.total === 1 ? "" : "s"}{params.q ? ` in “${params.q}”` : ""}{n > 0 ? ` · ${n} night${n > 1 ? "s" : ""}` : ""}</p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => go({ instant: params.instant === "true" ? undefined : "true" })} className={cn("flex items-center gap-1 rounded-full border px-3 py-1 text-[11px]", params.instant === "true" ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}><Zap className="size-3" />Instant book</button>
            <select value={params.sort ?? "newest"} onChange={(e) => go({ sort: e.target.value })} aria-label="Sort" className="rounded-full border bg-white px-3 py-1 text-[11px] text-slate-600 outline-none">
              <option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Top rated</option>
            </select>
          </div>
        </div>

        {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        {!error && results.shortlets.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-white p-10 text-center">
            <Home className="size-7 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No places match yet</p>
            <p className="text-xs text-muted-foreground">Try other dates, fewer filters or a nearby area. New shortlets are added every week.</p>
          </div>
        )}

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {results.shortlets.map((s) => (
            <li key={s.id}>
              <Link href={`/stays/${s.id}${stayQs ? `?${stayQs}` : ""}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-white transition-shadow hover:shadow-lg">
                <div className="relative aspect-[4/3] bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {s.cover ? <CdnImg w={400} src={s.cover} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-[1.02]" /> : <span className="flex size-full items-center justify-center"><Home className="size-7 text-slate-300" /></span>}
                  <div className="absolute left-2 top-2 flex gap-1">
                    {(s as any).sponsored && <span className="rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium text-white">Sponsored</span>}
                    {s.instant && <span className="flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-medium text-primary"><Zap className="size-3" />Instant</span>}
                    {s.isVerified && <span className="flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-medium text-emerald-700"><BadgeCheck className="size-3" />Verified</span>}
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-semibold text-slate-800">{s.title}</p>
                    {s.rating && <span className="flex shrink-0 items-center gap-0.5 text-[11px] text-slate-700"><Star className="size-3 fill-amber-400 text-amber-400" />{s.rating.average} ({s.rating.count})</span>}
                  </div>
                  <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground"><MapPin className="size-3 shrink-0" />{[s.area, s.city].filter(Boolean).join(", ")}</p>
                  <p className="text-[11px] text-muted-foreground">{s.bedrooms} bed{s.bedrooms === 1 ? "" : "s"} · sleeps {s.maxGuests}{s.minNights > 1 ? ` · ${s.minNights}-night minimum` : ""}</p>
                  <p className="mt-auto pt-2 text-sm font-bold text-slate-800">{naira(s.nightlyKobo)} <span className="text-[11px] font-normal text-muted-foreground">/ night</span>
                    {n > 0 && <span className="ml-1 text-[11px] font-normal text-muted-foreground">· about {naira(s.nightlyKobo * n)} for {n} night{n > 1 ? "s" : ""}</span>}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {results.hasMore && <Button variant="outline" className="mx-auto h-10 text-xs" onClick={() => go({ page: String(Number(params.page ?? 1) + 1) })}>Next page</Button>}
      </section>
    </div>
  );
}
