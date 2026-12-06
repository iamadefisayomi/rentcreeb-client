"use client";

import { ReactElement, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { Home } from "lucide-react";
import { cn, isCdnImage } from "@/lib/utils";
import { cdnLoader } from "@/lib/img";
import LoveButton from "./LoveButton";

const PERIOD: Record<string, string> = { yearly: "Year", annually: "Year", year: "Year", monthly: "Month", month: "Month", weekly: "Week", daily: "Night", nightly: "Night" };
const BADGE: Record<string, string> = { "for-rent": "For rent", "for-sale": "For sale", "short-let": "Short let" };

/** Badge on the photo: "Popular" for listings with many views, otherwise verified / how it's listed. */
function badgeFor(p: any) {
  // Paid placements are always labelled (master plan §13: sponsored placements must be labelled).
  if (p?.sponsored) return "Sponsored";
  if (p?.promotion === "premium") return "Premium";
  if (p?.promotion === "featured" || p?.promotion === "spotlight") return "Featured";
  if (Number(p?.views ?? 0) >= 50) return "Popular";
  if (p?.isVerified) return "Verified";
  return BADGE[p?.listedIn] ?? "For rent";
}
const naira = (n: number) => `₦${Math.round(Number(n) || 0).toLocaleString("en-NG")}`;

/**
 * Property card (Figma "Card 3", node 7013:10166): photo carousel with badge, arrows and save button; name and
 * address; short description; beds / baths / size; price with the arrow to open the listing. The whole card links
 * to the listing.
 */
export default function PropertyLayout({ property, favourites }: { property: any; favourites?: string[] }) {
  const href = `/property/${property?.slug ?? property?._id}`.toLowerCase();
  const images: string[] = (property?.images ?? []).filter((x: unknown) => typeof x === "string" && x);
  const per = property?.listedIn === "for-sale" ? null : PERIOD[String(property?.paymentFrequency ?? "").toLowerCase()] ?? (property?.paymentFrequency ? String(property.paymentFrequency) : "Year");
  const size = property?.floorArea ?? property?.landArea;
  const location = [property?.address, property?.city].filter(Boolean).join(", ") || [property?.city, property?.state].filter(Boolean).join(", ");

  return (
    <article className="group/card relative flex w-full flex-col gap-4 overflow-hidden rounded-[22px] bg-[#fbfcff] px-2 pb-6 pt-2 shadow-[0px_0px_50px_0px_rgba(94,97,135,0.15)] transition-shadow hover:shadow-[0px_0px_50px_0px_rgba(94,97,135,0.28)]">
      <ImageSlider images={images} title={property?.title} badge={badgeFor(property)}
        component={<LoveButton propertyId={property?._id} favourites={favourites} />} />

      <div className="flex w-full flex-col gap-5">
        <div className="flex flex-col gap-2 px-3">
          <h3 className="truncate text-sm font-semibold capitalize leading-none tracking-[-0.01em] text-[#1c1d38]">
            {/* The whole card opens the listing (the stretched link sits under the buttons). */}
            <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{property?.title}</Link>
          </h3>
          <p className="flex min-w-0 items-center gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/card/map-pin.svg" alt="" width={16} height={16} className="size-4 shrink-0" />
            <span className="truncate text-[11px] font-medium capitalize leading-none text-[#585b8b]">{location || "Nigeria"}</span>
          </p>
        </div>

        {property?.description ? (
          <p className="line-clamp-3 px-3 text-[11px] leading-[1.45] tracking-[-0.02em] text-[#585b8b]">{property.description}</p>
        ) : null}

        <div className="flex h-5 items-center justify-between gap-2 px-3">
          <Fact icon="bed" label={`${property?.bedrooms ?? 0} Bed${property?.bedrooms === 1 ? "" : "s"}`} />
          <Fact icon="bath" label={`${property?.bathrooms ?? 0} Bathroom${property?.bathrooms === 1 ? "" : "s"}`} />
          <Fact icon="square-meters" label={size ? `${Number(size).toLocaleString("en-NG")} m²` : "—"} />
        </div>

        <div className="flex items-center justify-between border-t border-[#c7ccf3] px-3 pt-4">
          <p className="flex min-w-0 items-end gap-0.5 whitespace-nowrap">
            <span className="truncate text-xl font-semibold leading-none tracking-[-0.02em] text-[#1c1d38]">{naira(property?.price)}</span>
            {per && <span className="text-[11px] leading-none tracking-[-0.02em] text-[#7276a8]">/{per}</span>}
          </p>
          <Link href={href} aria-label={`View ${property?.title ?? "property"}`} tabIndex={-1}
            className="relative z-10 flex size-[52px] shrink-0 items-center justify-center rounded-full bg-[#2e62ff] transition-transform group-hover/card:translate-x-0.5 hover:bg-[#2552d9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/card/arrow.svg" alt="" width={24} height={24} className="size-6" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function Fact({ icon, label }: { icon: string; label: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/icons/card/${icon}.svg`} alt="" width={20} height={20} className="size-5 shrink-0" />
      <span className="truncate whitespace-nowrap text-[11px] leading-[1.4] tracking-[-0.02em] text-[#585b8b]">{label}</span>
    </span>
  );
}

/** Photo area: 200px, rounded 16px; badge top-left, arrows top-right, save button bottom-right, dots at the bottom. */
export function ImageSlider({ images = [], component, badge, title }: { images?: string[]; component: ReactElement; badge?: string; title?: string }) {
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

  return (
    <div className="relative h-[200px] w-full shrink-0 overflow-hidden rounded-2xl bg-[#d3d7f7]" onPointerEnter={() => images.length > 1 && setAll(true)}>
      {images.length ? (
        <div ref={ref} className="size-full overflow-hidden">
          <div className="flex h-full">
            {shown.map((src, i) => (
              <div key={src + i} className="relative h-full min-w-0 flex-[0_0_100%]">
                <Image src={src} alt={`${title ?? "Property"} photo ${i + 1}`} fill sizes="(max-width: 768px) 100vw, 33vw" loader={isCdnImage(src) ? cdnLoader : undefined} loading="lazy" className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      ) : <div className="flex size-full items-center justify-center"><Home className="size-8 text-white/80" /></div>}

      {/* Top: badge + arrows */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-2">
        {badge ? (
          <span className="flex items-center gap-1 rounded-2xl bg-[#2e62ff] px-2.5 py-2 text-[11px] font-medium capitalize leading-none tracking-[-0.02em] text-[#fcfdfe]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/card/stars.svg" alt="" width={12} height={12} className="size-3" />{badge}
          </span>
        ) : <span />}
        {images.length > 1 && (
          <span className="pointer-events-auto flex items-center gap-2">
            {([-1, 1] as const).map((d) => (
              <button key={d} type="button" onClick={(e) => go(e, d)} aria-label={d < 0 ? "Previous photo" : "Next photo"}
                className="flex size-7 items-center justify-center rounded-full bg-[#fbfcff] transition-transform hover:scale-105">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/icons/card/${d < 0 ? "chevron-left" : "chevron-right"}.svg`} alt="" width={20} height={20} className="size-5" />
              </button>
            ))}
          </span>
        )}
      </div>

      {/* Bottom: photo position + save */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between p-2">
        {images.length > 1 ? (
          <span className="flex gap-1 pl-1">
            {images.slice(0, 6).map((_, i) => <span key={i} className={cn("h-1.5 rounded-full bg-white/70 transition-all", i === Math.min(index, 5) ? "w-4 bg-white" : "w-1.5")} />)}
          </span>
        ) : <span />}
        <span className="pointer-events-auto">{component}</span>
      </div>
    </div>
  );
}
