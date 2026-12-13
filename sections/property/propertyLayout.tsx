"use client";

import { ReactElement, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { BadgeCheck, Bath, BedDouble, Camera, ChevronLeft, ChevronRight, Home, MapPin, Ruler, Sofa, Sparkles, Star } from "lucide-react";
import { cn, isCdnImage } from "@/lib/utils";
import { cdnLoader } from "@/lib/img";
import LoveButton from "./LoveButton";
import { propertyPath } from "@/lib/listingUrl";

const PERIOD: Record<string, string> = { yearly: "year", annually: "year", year: "year", quarterly: "quarter", monthly: "month", month: "month", weekly: "week", daily: "night", nightly: "night" };
const LISTED: Record<string, { label: string; tone: string }> = {
  "for-rent": { label: "For rent", tone: "bg-white/95 text-slate-900" },
  "for-sale": { label: "For sale", tone: "bg-emerald-500 text-white" },
  "short-let": { label: "Short let", tone: "bg-violet-500 text-white" },
};

/** Paid placements are always labelled (sponsored placements must be labelled); then popularity. */
function placementFor(p: any): string | null {
  if (p?.sponsored) return "Sponsored";
  if (p?.promotion === "premium") return "Premium";
  if (p?.promotion === "featured" || p?.promotion === "spotlight") return "Featured";
  if (Number(p?.views ?? 0) >= 50) return "Popular";
  return null;
}
const naira = (n: number) => `₦${Math.round(Number(n) || 0).toLocaleString("en-NG")}`;
const isNew = (d?: string | Date) => !!d && Date.now() - new Date(d).getTime() < 7 * 86_400_000;

/**
 * Property card: photo carousel (listing type, placement, verified, save), then price, title, location and the key
 * facts. The whole card opens the listing; the save button and photo arrows sit above that link.
 */
export default function PropertyLayout({ property, favourites }: { property: any; favourites?: string[] }) {
  const href = propertyPath(property ?? {});
  const images: string[] = (property?.images ?? []).filter((x: unknown) => typeof x === "string" && x);
  const forSale = property?.listedIn === "for-sale";
  const per = forSale ? null : PERIOD[String(property?.paymentFrequency ?? "").toLowerCase()] ?? (property?.listedIn === "short-let" ? "night" : "year");
  const size = Number(property?.floorArea ?? property?.landArea) || null;
  const location = [property?.address, property?.city, property?.state].filter(Boolean).join(", ") || "Nigeria";
  const listed = LISTED[property?.listedIn] ?? LISTED["for-rent"];
  const rented = property?.backendStatus === "rented";
  const rating = Number(property?.averageRating) || 0;
  const reviews = Number(property?.reviewCount) || 0;
  const furnished = typeof property?.furnished === "string" && property.furnished && !/^un/i.test(property.furnished) ? property.furnished : null;

  const facts = [
    { icon: BedDouble, label: `${property?.bedrooms ?? 0} bed${property?.bedrooms === 1 ? "" : "s"}`, show: (property?.bedrooms ?? 0) > 0 },
    { icon: Bath, label: `${property?.bathrooms ?? 0} bath${property?.bathrooms === 1 ? "" : "s"}`, show: (property?.bathrooms ?? 0) > 0 },
    { icon: Ruler, label: size ? `${size.toLocaleString("en-NG")} m²` : "", show: !!size },
    { icon: Sofa, label: furnished ? String(furnished).replace(/[-_]/g, " ") : "", show: !!furnished },
  ].filter((f) => f.show);

  return (
    <article className="group/card relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-900/10">
      <ImageSlider
        images={images}
        title={property?.title}
        topLeft={
          <>
            <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-sm", listed.tone)}>{listed.label}</span>
            {placementFor(property) && (
              <span className="flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
                <Sparkles aria-hidden className="size-3" />{placementFor(property)}
              </span>
            )}
            {!placementFor(property) && isNew(property?.createdAt) && (
              <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-semibold text-slate-900 shadow-sm">New</span>
            )}
          </>
        }
        component={<LoveButton propertyId={property?._id} favourites={favourites} className="size-9 shadow-md" />}
        overlay={rented ? <span className="rounded-full bg-slate-900/85 px-3 py-1.5 text-[11px] font-semibold text-white">{forSale ? "Sold" : "Let"}</span> : null}
      />

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="flex min-w-0 items-baseline gap-1">
            <span className="truncate text-lg font-semibold tracking-tight text-slate-900">{naira(property?.price)}</span>
            {per && <span className="shrink-0 text-[11px] text-slate-500">/ {per}</span>}
          </p>
          {reviews > 0 && rating > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-700" aria-label={`Rated ${rating.toFixed(1)} out of 5 from ${reviews} review${reviews === 1 ? "" : "s"}`}>
              <Star aria-hidden className="size-3.5 fill-amber-400 text-amber-400" />{rating.toFixed(1)}
              <span className="text-slate-500">({reviews})</span>
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold capitalize leading-snug text-slate-900">
            {/* The whole card opens the listing (the stretched link sits under the buttons). */}
            <Link href={href} className="line-clamp-1 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{property?.title || "Property"}</Link>
            {property?.isVerified && <BadgeCheck aria-label="Verified listing" className="size-4 shrink-0 text-primary" />}
          </h3>
          <p className="flex min-w-0 items-center gap-1 text-[11px] text-slate-500">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate capitalize">{location}</span>
          </p>
        </div>

        {(facts.length > 0 || property?.type) && (
          <ul className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            {property?.type && <li className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-medium capitalize text-blue-700">{String(property.type)}</li>}
            {facts.map(({ icon: Icon, label }) => (
              <li key={label} className={cn("flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-700", !label.endsWith("m²") && "capitalize")}>
                <Icon aria-hidden className="size-3.5 text-slate-500" />{label}
              </li>
            ))}
          </ul>
        )}

        {property?.inspectionFee != null && !forSale && (
          <p className="text-[10px] text-slate-500">
            {Number(property.inspectionFee) > 0 ? <>Inspection {naira(property.inspectionFee)}, held until your visit is confirmed</> : "Free inspection"}
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * Photo area (4:3): only the cover loads at first; the rest load when someone starts browsing this card, so a grid of
 * 20 cards doesn't download 100+ photos up front. Arrows show on hover or keyboard focus.
 */
export function ImageSlider({ images = [], component, badge, topLeft, overlay, title }: {
  images?: string[]; component: ReactElement; badge?: string; topLeft?: ReactElement; overlay?: ReactElement | null; title?: string;
}) {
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

  return (
    <div className="group/photo relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100" onPointerEnter={() => images.length > 1 && setAll(true)}>
      {images.length ? (
        <div ref={ref} className="size-full overflow-hidden">
          <div className="flex h-full">
            {shown.map((src, i) => (
              <div key={src + i} className="relative h-full min-w-0 flex-[0_0_100%]">
                <Image src={src} alt={`${title ?? "Property"} photo ${i + 1}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                  loader={isCdnImage(src) ? cdnLoader : undefined} loading="lazy"
                  className="object-cover text-transparent transition-transform duration-700 group-hover/card:scale-105" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-slate-100 to-blue-50 text-slate-400">
          <Home aria-hidden className="size-8" /><span className="text-[10px]">No photos yet</span>
        </div>
      )}

      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />

      {/* Top: labels + save */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3">
        <span className="flex flex-wrap items-center gap-1.5">
          {topLeft ?? (badge ? <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-white">{badge}</span> : null)}
        </span>
        <span className="pointer-events-auto">{component}</span>
      </div>

      {overlay && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/40 backdrop-grayscale">{overlay}</div>}

      {/* Arrows: visible on hover or when focused */}
      {images.length > 1 && (
        <div className="pointer-events-none absolute inset-y-0 inset-x-2 z-20 flex items-center justify-between">
          {([-1, 1] as const).map((d) => (
            <button key={d} type="button" onClick={(e) => go(e, d)} aria-label={d < 0 ? "Previous photo" : "Next photo"}
              className="pointer-events-auto flex size-8 items-center justify-center rounded-full bg-white/95 text-slate-800 opacity-0 shadow-md transition-all hover:scale-105 focus-visible:opacity-100 group-hover/photo:opacity-100 [@media(hover:none)]:opacity-100">
              {d < 0 ? <ChevronLeft aria-hidden className="size-4" /> : <ChevronRight aria-hidden className="size-4" />}
            </button>
          ))}
        </div>
      )}

      {/* Bottom: photo position + count */}
      {images.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between p-3">
          <span className="flex gap-1">
            {images.slice(0, 6).map((_, i) => <span key={i} className={cn("h-1.5 rounded-full bg-white/60 transition-all", i === Math.min(index, 5) ? "w-4 bg-white" : "w-1.5")} />)}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white">
            <Camera aria-hidden className="size-3" />{images.length}
          </span>
        </div>
      )}
    </div>
  );
}
