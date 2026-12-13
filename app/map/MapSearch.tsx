"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, Bath, BedDouble, Home, List, LoaderCircle, LocateFixed, Map as MapIcon, MapPin, Search, SlidersHorizontal, X, ZoomIn } from "lucide-react";
import CdnImg from "@/components/CdnImg";
import { cn } from "@/lib/utils";
import { shortNaira, type Box, type Pin, type View } from "./mapShared";
import { propertyPath } from "@/lib/listingUrl";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="flex size-full items-center justify-center bg-slate-100 text-xs text-slate-500"><LoaderCircle aria-hidden className="mr-2 size-4 animate-spin" />Loading map…</div>,
});

const LAGOS: View = { lat: 6.5244, lng: 3.3792, zoom: 12 };
const CITIES: (View & { name: string })[] = [
  { name: "Lagos", ...LAGOS },
  { name: "Lekki", lat: 6.4474, lng: 3.4723, zoom: 13 },
  { name: "Abuja", lat: 9.0579, lng: 7.4951, zoom: 12 },
  { name: "Port Harcourt", lat: 4.8156, lng: 7.0498, zoom: 12 },
  { name: "Ibadan", lat: 7.3775, lng: 3.947, zoom: 12 },
];
const KINDS = [{ v: "", label: "All" }, { v: "rent", label: "Rent" }, { v: "outright", label: "Buy" }] as const;
const BEDS = ["", "1", "2", "3", "4"];
const PRICES = [
  { v: "", label: "Any price" }, { v: "1000000", label: "Up to ₦1M" }, { v: "3000000", label: "Up to ₦3M" },
  { v: "5000000", label: "Up to ₦5M" }, { v: "10000000", label: "Up to ₦10M" }, { v: "50000000", label: "Up to ₦50M" },
];
const TYPES = [
  { v: "", label: "Any type" }, { v: "apartment", label: "Apartment" }, { v: "house", label: "House" }, { v: "duplex", label: "Duplex" },
  { v: "bungalow", label: "Bungalow" }, { v: "terrace", label: "Terrace" }, { v: "studio", label: "Studio" }, { v: "self_contain", label: "Self-contain" },
  { v: "room", label: "Room" }, { v: "shop", label: "Shop" }, { v: "office", label: "Office" }, { v: "land", label: "Land" },
];
const PER: Record<string, string> = { year: "/yr", month: "/mo", night: "/night" };
type Place = { label: string; detail: string; lat: number; lng: number; zoom: number };

const num = (v: string | null, d: number) => (v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);

/** Map search: results list beside the map, a place search, filters, and "search as the map moves". State lives in the URL. */
export default function MapSearch() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Old links used ?lat=&lon=; new ones also carry the zoom.
  const initial = useMemo<View>(() => ({
    lat: num(sp.get("lat"), LAGOS.lat), lng: num(sp.get("lng") ?? sp.get("lon"), LAGOS.lng), zoom: Math.min(18, Math.max(6, num(sp.get("z"), sp.get("lat") ? 14 : LAGOS.zoom))),
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [kind, setKind] = useState(sp.get("kind") ?? "");
  const [beds, setBeds] = useState(sp.get("beds") ?? "");
  const [maxPrice, setMaxPrice] = useState(sp.get("maxPrice") ?? "");
  const [type, setType] = useState(sp.get("type") ?? "");
  const [verified, setVerified] = useState(sp.get("verified") === "true");
  const [showFilters, setShowFilters] = useState(false);
  const [mobileView, setMobileView] = useState<"map" | "list">("map");

  const [box, setBox] = useState<Box | null>(null);
  const [view, setView] = useState<View>(initial);
  const [target, setTarget] = useState<View | null>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "zoom" | "error">("loading");
  const [capped, setCapped] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  // Load pins for the visible area whenever it or a filter changes (debounced; stale answers are dropped).
  useEffect(() => {
    if (!box) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setStatus("loading");
      const q = new URLSearchParams({ minLat: String(box.minLat), maxLat: String(box.maxLat), minLng: String(box.minLng), maxLng: String(box.maxLng) });
      if (kind === "outright") q.set("period", "outright");
      if (beds) q.set("beds", beds);
      if (maxPrice) q.set("maxPrice", maxPrice);
      if (type) q.set("type", type);
      if (verified) q.set("verified", "true");
      try {
        const res = await fetch(`/api/map?${q}`, { signal: ctl.signal });
        const data = await res.json();
        if (data.error === "zoom") { setPins([]); setStatus("zoom"); return; }
        if (!res.ok) throw new Error(data.error);
        const all: Pin[] = data.pins ?? [];
        setPins(kind === "rent" ? all.filter((p) => p.price_period !== "outright") : all);
        setCapped(!!data.capped);
        setStatus("idle");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setStatus("error");
      }
    }, 350);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [box, kind, beds, maxPrice, type, verified]);

  // Keep the URL in step (shareable link, back button returns to the same view), without adding history entries.
  useEffect(() => {
    const t = setTimeout(() => {
      const q = new URLSearchParams({ lat: view.lat.toFixed(4), lng: view.lng.toFixed(4), z: String(view.zoom) });
      if (kind) q.set("kind", kind);
      if (beds) q.set("beds", beds);
      if (maxPrice) q.set("maxPrice", maxPrice);
      if (type) q.set("type", type);
      if (verified) q.set("verified", "true");
      router.replace(`${pathname}?${q}`, { scroll: false });
    }, 600);
    return () => clearTimeout(t);
  }, [view, kind, beds, maxPrice, type, verified, router, pathname]);

  const onMove = useCallback((b: Box, v: View) => { setBox(b); setView(v); }, []);
  const select = useCallback((id: string) => {
    setActiveId(id);
    const el = listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);
  const filterCount = [kind, beds, maxPrice, type, verified ? "1" : ""].filter(Boolean).length;
  const clear = () => { setKind(""); setBeds(""); setMaxPrice(""); setType(""); setVerified(false); };
  const active = pins.find((p) => p.id === activeId) ?? null;

  return (
    <div className="flex h-[calc(100dvh-4rem)] w-full flex-col bg-white">
      {/* Search + filters */}
      <div className="relative z-20 flex flex-col gap-3 border-b bg-white px-3 py-3 md:px-4">
        <div className="flex items-center gap-2">
          <PlaceSearch onPick={(p) => setTarget({ lat: p.lat, lng: p.lng, zoom: p.zoom })} />
          <button type="button" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} aria-controls="map-filters" aria-label={filterCount ? `Filters, ${filterCount} on` : "Filters"}
            className={cn("relative flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors", showFilters ? "border-primary bg-primary/5 text-primary" : "text-slate-700 hover:bg-slate-50")}>
            <SlidersHorizontal aria-hidden className="size-4" /><span className="hidden sm:inline">Filters</span>
            {filterCount > 0 && <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[9px] text-white">{filterCount}</span>}
          </button>
          <NearMe onFound={(v) => setTarget(v)} />
        </div>

        <div id="map-filters" className={cn("flex-wrap items-center gap-2", showFilters ? "flex" : "hidden md:flex")}>
          <div role="radiogroup" aria-label="Listing type" className="flex rounded-full border p-0.5">
            {KINDS.map((k) => (
              <button key={k.v} type="button" role="radio" aria-checked={kind === k.v} onClick={() => setKind(k.v)}
                className={cn("rounded-full px-3 py-1.5 text-[11px] font-medium", kind === k.v ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900")}>{k.label}</button>
            ))}
          </div>
          <div role="radiogroup" aria-label="Bedrooms" className="flex rounded-full border p-0.5">
            {BEDS.map((b) => (
              <button key={b || "any"} type="button" role="radio" aria-checked={beds === b} onClick={() => setBeds(b)}
                className={cn("rounded-full px-2.5 py-1.5 text-[11px] font-medium", beds === b ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900")}>{b ? `${b}+ bed` : "Any beds"}</button>
            ))}
          </div>
          <select aria-label="Maximum price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="h-9 rounded-full border bg-white px-3 text-[11px] text-slate-700">
            {PRICES.map((p) => <option key={p.v} value={p.v}>{p.label}</option>)}
          </select>
          <select aria-label="Property type" value={type} onChange={(e) => setType(e.target.value)} className="h-9 rounded-full border bg-white px-3 text-[11px] text-slate-700">
            {TYPES.map((p) => <option key={p.v} value={p.v}>{p.label}</option>)}
          </select>
          <label className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] text-slate-700">
            <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="accent-primary" />Verified only
          </label>
          {filterCount > 0 && <button type="button" onClick={clear} className="text-[11px] font-medium text-primary underline underline-offset-2">Clear</button>}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {CITIES.map((c) => (
            <button key={c.name} type="button" onClick={() => setTarget(c)}
              className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200">{c.name}</button>
          ))}
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1">
        {/* Results list */}
        <section aria-label="Homes in this area"
          className={cn("min-h-0 w-full flex-col border-r bg-slate-50 md:flex md:w-[380px] lg:w-[420px]", mobileView === "list" ? "flex" : "hidden")}>
          <p className="flex items-center justify-between border-b bg-white px-4 py-2.5 text-[11px] text-slate-600" aria-live="polite">
            <span>
              {status === "loading" ? "Searching this area…" : status === "zoom" ? "Zoom in to see homes" : status === "error" ? "We couldn't load homes. Move the map to try again." :
                <><b className="text-slate-900">{pins.length}{capped ? "+" : ""}</b> {pins.length === 1 ? "home" : "homes"} in this area</>}
            </span>
            {status === "loading" && <LoaderCircle aria-hidden className="size-3.5 animate-spin text-primary" />}
          </p>
          <ul ref={listRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
            {status === "idle" && pins.length === 0 && (
              <li className="flex flex-col items-center gap-2 rounded-2xl border bg-white px-4 py-10 text-center">
                <MapPin aria-hidden className="size-6 text-primary" />
                <p className="text-xs font-semibold text-slate-900">No homes here yet</p>
                <p className="text-[11px] text-slate-500">Zoom out, move the map{filterCount ? " or clear your filters" : ""} to see more.</p>
                {filterCount > 0 && <button type="button" onClick={clear} className="mt-1 text-[11px] font-medium text-primary underline">Clear filters</button>}
              </li>
            )}
            {status === "zoom" && (
              <li className="flex flex-col items-center gap-2 rounded-2xl border bg-white px-4 py-10 text-center">
                <ZoomIn aria-hidden className="size-6 text-primary" />
                <p className="text-[11px] text-slate-500">This area is too large. Zoom in, or pick a city above.</p>
              </li>
            )}
            {pins.map((p) => (
              <li key={p.id} data-id={p.id}>
                <ResultCard p={p} active={p.id === activeId} onHover={() => setActiveId(p.id)} />
              </li>
            ))}
          </ul>
        </section>

        {/* Map */}
        <div className={cn("relative min-h-0 flex-1", mobileView === "map" ? "block" : "hidden md:block")}>
          <MapView initial={initial} pins={pins} activeId={activeId} onSelect={select} onMove={onMove} target={target} />
          {status === "loading" && (
            <span className="pointer-events-none absolute left-1/2 top-3 z-[500] flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-md">
              <LoaderCircle aria-hidden className="size-3.5 animate-spin text-primary" />Searching…
            </span>
          )}
          {status === "zoom" && (
            <span className="absolute left-1/2 top-3 z-[500] -translate-x-1/2 rounded-full bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-white shadow-md">Zoom in to see homes</span>
          )}
          {/* Selected home (mobile and desktop) */}
          {active && (
            <div className="absolute inset-x-3 bottom-4 z-[600] mx-auto max-w-sm md:hidden">
              <div className="relative">
                <ResultCard p={active} active onHover={() => {}} />
                <button type="button" aria-label="Close" onClick={() => setActiveId(null)} className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full bg-slate-900 text-white shadow">
                  <X aria-hidden className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile: switch between map and list */}
        <button type="button" onClick={() => setMobileView((v) => (v === "map" ? "list" : "map"))}
          className={cn("absolute left-1/2 z-[700] flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg md:hidden", active && mobileView === "map" ? "bottom-36" : "bottom-5")}>
          {mobileView === "map" ? <><List aria-hidden className="size-4" />List ({pins.length})</> : <><MapIcon aria-hidden className="size-4" />Map</>}
        </button>
      </div>
    </div>
  );
}

function ResultCard({ p, active, onHover }: { p: Pin; active: boolean; onHover: () => void }) {
  return (
    <Link href={propertyPath({ id: p.id, title: p.title, area: p.area })} onMouseEnter={onHover} onFocus={onHover}
      className={cn("flex gap-3 rounded-2xl border bg-white p-2 transition-all hover:shadow-md", active ? "border-primary ring-2 ring-primary/20" : "border-slate-200")}>
      <span className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
        {p.cover ? <CdnImg src={p.cover} w={96} alt="" className="size-full object-cover" /> : <Home aria-hidden className="m-auto mt-8 size-6 text-slate-300" />}
      </span>
      <span className="flex min-w-0 flex-col gap-1 py-0.5">
        <span className="text-sm font-semibold text-slate-900">{shortNaira(p.price_kobo)}<span className="text-[10px] font-normal text-slate-500">{PER[p.price_period ?? ""] ?? ""}</span></span>
        <span className="flex items-center gap-1 text-xs font-medium capitalize text-slate-800">
          <span className="line-clamp-1">{p.title}</span>{p.is_verified && <BadgeCheck aria-label="Verified" className="size-3.5 shrink-0 text-primary" />}
        </span>
        {p.area && <span className="flex items-center gap-1 text-[11px] capitalize text-slate-500"><MapPin aria-hidden className="size-3" /><span className="line-clamp-1">{p.area}</span></span>}
        <span className="mt-auto flex items-center gap-2 text-[10px] text-slate-600">
          {!!p.bedrooms && <span className="flex items-center gap-0.5"><BedDouble aria-hidden className="size-3" />{p.bedrooms} bed</span>}
          {!!p.bathrooms && <span className="flex items-center gap-0.5"><Bath aria-hidden className="size-3" />{p.bathrooms} bath</span>}
          {p.property_type && <span className="capitalize">{p.property_type.replace(/_/g, " ")}</span>}
        </span>
      </span>
    </Link>
  );
}

/** Search box with suggestions: states, local governments and neighbourhoods. Arrow keys + Enter to pick. */
function PlaceSearch({ onPick }: { onPick: (p: Place) => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/places?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal }).then((r) => r.json()).then((d) => { setHits(d.places ?? []); setI(0); }).catch(() => {});
    }, 200);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);
  const pick = (p: Place) => { onPick(p); setQ(p.label); setOpen(false); };
  return (
    <div className="relative min-w-0 flex-1">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input type="search" value={q} placeholder="Search a city, area or neighbourhood" aria-label="Search a place"
        role="combobox" aria-expanded={open && hits.length > 0} aria-controls="place-results" aria-autocomplete="list"
        aria-activedescendant={open && hits[i] ? `place-${i}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(x + 1, hits.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
          if (e.key === "Enter" && hits[i]) { e.preventDefault(); pick(hits[i]); }
          if (e.key === "Escape") setOpen(false);
        }}
        className="h-10 w-full rounded-xl border bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-primary focus:bg-white" />
      {open && hits.length > 0 && (
        <ul id="place-results" role="listbox" className="absolute inset-x-0 top-11 z-[800] overflow-hidden rounded-xl border bg-white py-1 shadow-xl">
          {hits.map((p, n) => (
            <li key={`${p.label}-${p.detail}`} id={`place-${n}`} role="option" aria-selected={n === i}
              onMouseDown={(e) => { e.preventDefault(); pick(p); }} onMouseEnter={() => setI(n)}
              className={cn("flex cursor-pointer items-center gap-2 px-3 py-2", n === i && "bg-slate-50")}>
              <MapPin aria-hidden className="size-3.5 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-medium text-slate-900">{p.label}</span>
                <span className="truncate text-[10px] text-slate-500">{p.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NearMe({ onFound }: { onFound: (v: View) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <button type="button" disabled={busy} title={err || "Homes near me"} aria-label="Show homes near me"
        onClick={() => {
          if (!navigator.geolocation) { setErr("Location isn't available in this browser"); return; }
          setBusy(true); setErr("");
          navigator.geolocation.getCurrentPosition(
            (pos) => { setBusy(false); onFound({ lat: pos.coords.latitude, lng: pos.coords.longitude, zoom: 14 }); },
            () => { setBusy(false); setErr("We couldn't get your location"); },
            { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
          );
        }}
        className="flex size-10 shrink-0 items-center justify-center rounded-xl border text-slate-700 hover:bg-slate-50 disabled:opacity-60">
        {busy ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <LocateFixed aria-hidden className="size-4" />}
      </button>
      {err && <span role="status" className="sr-only">{err}</span>}
    </>
  );
}
