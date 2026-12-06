"use client";

import { ReactElement, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowUpRight, BadgeCheck, Bath, BedDouble, ChevronLeft, ChevronRight, Crown, Flame, Home, MapPin, Maximize2, Sparkles } from "lucide-react";
import { cn, isCdnImage } from "@/lib/utils";
import { cdnLoader } from "@/lib/img";
import LoveButton from "./LoveButton";

const PERIOD: Record<string, string> = { yearly: "year", annually: "year", year: "year", monthly: "month", month: "month", weekly: "week", daily: "night", nightly: "night" };
const BADGE: Record<string, string> = { "for-rent": "For rent", "for-sale": "For sale", "short-let": "Short let" };

type Badge = { label: string; tone: "gold" | "blue" | "fire" | "green" | "plain" };

/** Badge on the photo: paid placements first (always labelled), then popularity / verification, then how it's listed. */
function badgeFor(p: any): Badge {
  if (p?.sponsored) return { label: "Sponsored", tone: "plain" };
  if (p?.promotion === "premium") return { label: "Premium", tone: "gold" };
  if (p?.promotion === "featured" || p?.promotion === "spotlight") return { label: "Featured", tone: "blue" };
  if (Number(p?.views ?? 0) >= 50) return { label: "Popular", tone: "fire" };
  if (p?.isVerified) return { label: "Verified", tone: "green" };
  return { label: BADGE[p?.listedIn] ?? "For rent", tone: "plain" };
}

const TONE: Record<Badge["tone"], { icon: ReactElement; cls: string }> = {
  gold: { icon: <Crown className="size-3" />, cls: "bg-amber-400/95 text-amber-950" },
  blue: { icon: <Sparkles className="size-3" />, cls: "bg-[#2e62ff]/95 text-white" },
  fire: { icon: <Flame className="size-3" />, cls: "bg-rose-500/95 text-white" },
  green: { icon: <BadgeCheck className="size-3" />, cls: "bg-emerald-500/95 text-white" },
  plain: { icon: <></>, cls: "bg-white/90 text-[#1c1d38]" },
};

const naira = (n: number) => `₦${Math.round(Number(n) || 0).toLocaleString("en-NG")}`;

/**
 * Property card: tall photo carousel with a status badge, hover arrows, photo dots and save button; then name,
 * location, a two-line description, key facts as chips, and the price with a button to open the listing.
 * The whole card links to the listing.
 */
export default function PropertyLayout({ property, favourites }: { property: any; favourites?: string[] }) {
  const href = `/property/${property?.slug ?? property?._id}`.toLowerCase();
  const images: string[] = (property?.images ?? []).filter((x: unknown) => typeof x === "string" && x);
  const per = property?.listedIn === "for-sale" ? null : PERIOD[String(property?.paymentFrequency ?? "").toLowerCase()] ?? (property?.paymentFrequency ? String(property.paymentFrequency).toLowerCase() : "year");
  const size = property?.floorArea ?? property?.landArea;
  const location = [property?.address, property?.city].filter(Boolean).join(", ") || [property?.city, property?.state].filter(Boolean).join(", ");
  const beds = property?.bedrooms ?? 0;
  const baths = property?.bathrooms ?? 0;

  return (
    <article
      className={cn(
        "group/card relative flex w-full flex-col overflow-hidden rounded-[28px] bg-white p-2",
        "ring-1 ring-[#e4e7fb] shadow-[0_1px_2px_rgba(28,29,56,0.04),0_12px_32px_-12px_rgba(46,98,255,0.18)]",
        "transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgba(28,29,56,0.05),0_28px_48px_-16px_rgba(46,98,255,0.32)]",
        "focus-within:ring-2 focus-within:ring-[#2e62ff]"
      )}
    >
      <ImageSlider images={images} title={property?.title} badge={badgeFor(property)}
        component={<LoveButton propertyId={property?._id} favourites={favourites} />} />

      <div className="flex flex-1 flex-col gap-4 px-3 pb-3 pt-4">
        <div className="flex flex-col gap-1.5">
          <h3 className="truncate text-[17px] font-semibold capitalize leading-tight tracking-[-0.015em] text-[#14152e]">
            {/* The whole card opens the listing (the stretched link sits under the buttons). */}
            <Link href={href} className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none">{property?.title}</Link>
          </h3>
          <p className="flex min-w-0 items-center gap-1.5 text-[13px] text-[#6a6e9c]">
            <MapPin className="size-3.5 shrink-0 text-[#2e62ff]" strokeWidth={2.25} aria-hidden />
            <span className="truncate capitalize">{location || "Nigeria"}</span>
          </p>
        </div>

        {property?.description ? (
          <p className="line-clamp-2 text-[13px] leading-[1.55] text-[#6a6e9c]">{property.description}</p>
        ) : null}

        <ul className="flex flex-wrap gap-2">
          <Fact icon={<BedDouble className="size-4" />} label={`${beds} ${beds === 1 ? "bed" : "beds"}`} />
          <Fact icon={<Bath className="size-4" />} label={`${baths} ${baths === 1 ? "bath" : "baths"}`} />
          {size ? <Fact icon={<Maximize2 className="size-3.5" />} label={`${Number(size).toLocaleString("en-NG")} m²`} /> : null}
        </ul>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-dashed border-[#d9ddf6] pt-4">
          <p className="flex min-w-0 items-baseline gap-1 whitespace-nowrap">
            <span className="truncate text-[22px] font-bold leading-none tracking-[-0.03em] text-[#14152e] tabular-nums">{naira(property?.price)}</span>
            {per && <span className="text-xs font-medium text-[#8c90b8]">/ {per}</span>}
          </p>
          <Link href={href} aria-label={`View ${property?.title ?? "property"}`} tabIndex={-1}
            className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-[#14152e] text-white transition-all duration-300 group-hover/card:bg-[#2e62ff] hover:scale-105">
            <ArrowUpRight className="size-5 transition-transform duration-300 group-hover/card:translate-x-px group-hover/card:-translate-y-px" strokeWidth={2.25} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function Fact({ icon, label }: { icon: ReactElement; label: string }) {
  return (
    <li className="flex items-center gap-1.5 rounded-full bg-[#f2f4ff] px-3 py-1.5 text-xs font-medium text-[#3d4070]">
      <span className="text-[#2e62ff]">{icon}</span>
      <span className="whitespace-nowrap">{label}</span>
    </li>
  );
}

/** Photo area: 4:3-ish, rounded; badge top-left, arrows on hover at the sides, dots bottom-left, save button bottom-right. */
export function ImageSlider({ images = [], component, badge, title }: { images?: string[]; component: ReactElement; badge?: Badge | string; title?: string }) {
  // Only the cover photo is in the page at first; the others are added when someone starts browsing this card
  // (hovering the photo or using an arrow), so a grid of 20 cards doesn't download 100+ photos up front.
  const [all, setAll] = useState(false);
  const shown = all ? images : images.slice(0, 1);
  const [ref, api] = useEmblaCarousel({ loop: images.length > 1 });
  const [index, setIndex] = useState(0);
  const pending = useRef<-1 | 1 | null>(null);
  useEffect(() => {
    if (!api) return;
    const on = () => setIndex(api.selectedScrollSnap());
    api.on("select", on);
    return () => { api.off("select", on); };
  }, [api]);
  // After the extra photos are added, finish the arrow press that asked for them.
  useEffect(() => {
    if (!api || !all || !pending.current) return;
    api.reInit();
    if (pending.current < 0) api.scrollPrev(); else api.scrollNext();
    pending.current = null;
  }, [api, all]);
  const go = useCallback((e: React.MouseEvent, dir: -1 | 1) => {
    e.preventDefault(); e.stopPropagation();
    if (!all) { pending.current = dir; setAll(true); return; }
    if (dir < 0) api?.scrollPrev(); else api?.scrollNext();
  }, [api, all]);

  const b: Badge | null = typeof badge === "string" ? { label: badge, tone: "plain" } : badge ?? null;
  const tone = b ? TONE[b.tone] : null;
  const arrow = "flex size-9 items-center justify-center rounded-full bg-white/90 text-[#14152e] shadow-md backdrop-blur transition-all duration-200 hover:scale-105 hover:bg-white focus-visible:opacity-100 opacity-0 group-hover/card:opacity-100 [@media(hover:none)]:opacity-100";

  return (
    <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#dfe3fb] to-[#c9cff5]" onPointerEnter={() => images.length > 1 && setAll(true)}>
      {images.length ? (
        <div className="size-full transition-transform duration-700 ease-out group-hover/card:scale-[1.04]">
          <div ref={ref} className="size-full overflow-hidden">
            <div className="flex h-full">
              {shown.map((src, i) => (
                <div key={src + i} className="relative h-full min-w-0 flex-[0_0_100%]">
                  <Image src={src} alt={`${title ?? "Property"} photo ${i + 1}`} fill sizes="(max-width: 768px) 100vw, 33vw" loader={isCdnImage(src) ? cdnLoader : undefined} loading="lazy" className="object-cover" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : <div className="flex size-full items-center justify-center"><Home className="size-10 text-white/80" strokeWidth={1.5} /></div>}

      {/* Scrims so the badge, dots and save button stay readable on any photo */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-gradient-to-b from-black/30 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-black/45 to-transparent" />

      {/* Top-left: badge */}
      {b && tone && (
        <span className={cn("pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold leading-none shadow-sm backdrop-blur", tone.cls)}>
          {tone.icon}{b.label}
        </span>
      )}

      {/* Sides: arrows (hover on desktop, always on touch) */}
      {images.length > 1 && (
        <div className="pointer-events-none absolute inset-x-2 top-1/2 z-20 flex -translate-y-1/2 items-center justify-between">
          <button type="button" onClick={(e) => go(e, -1)} aria-label="Previous photo" className={cn(arrow, "pointer-events-auto")}><ChevronLeft className="size-5" /></button>
          <button type="button" onClick={(e) => go(e, 1)} aria-label="Next photo" className={cn(arrow, "pointer-events-auto")}><ChevronRight className="size-5" /></button>
        </div>
      )}

      {/* Bottom: photo position + save */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-3">
        {images.length > 1 ? (
          <span className="flex items-center gap-1 pb-1.5 pl-0.5">
            {images.slice(0, 6).map((_, i) => <span key={i} className={cn("h-1.5 rounded-full transition-all duration-300", i === Math.min(index, 5) ? "w-5 bg-white" : "w-1.5 bg-white/60")} />)}
          </span>
        ) : <span />}
        <span className="pointer-events-auto">{component}</span>
      </div>
    </div>
  );
}