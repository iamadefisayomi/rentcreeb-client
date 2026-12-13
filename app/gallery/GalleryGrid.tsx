"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Bath, BedDouble, ChevronLeft, ChevronRight, Expand, MapPin, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { GalleryImage } from "@/actions/properties";
import CdnImg from "@/components/CdnImg";
import { cn } from "@/lib/utils";

const KINDS = [{ v: "", label: "All homes" }, { v: "for-rent", label: "For rent" }, { v: "for-sale", label: "For sale" }, { v: "short-let", label: "Short let" }];
const PER: Record<string, string> = { year: "/ year", month: "/ month", night: "/ night" };
const naira = (n?: number) => `₦${Math.round(Number(n) || 0).toLocaleString("en-NG")}`;

/** Masonry photo wall with type and area filters, and one shared viewer (keys, swipe, other photos of the same home). */
export default function GalleryGrid({ images }: { images: GalleryImage[] }) {
  const [kind, setKind] = useState("");
  const [area, setArea] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  const areas = useMemo(() => {
    const count = new Map<string, number>();
    for (const i of images) if (i.area) count.set(i.area, (count.get(i.area) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a]) => a);
  }, [images]);
  const shown = useMemo(() => images.filter((i) => (!kind || i.listedIn === kind) && (!area || i.area === area)), [images, kind, area]);
  const kinds = KINDS.filter((k) => !k.v || images.some((i) => i.listedIn === k.v));

  const count = shown.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + count) % count)), [count]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  if (!images.length) return <p className="py-20 text-center text-xs text-slate-400">No photos yet. Check back soon.</p>;
  const current = open === null ? null : shown[open];
  const siblings = current?.listingId ? shown.map((s, i) => ({ s, i })).filter(({ s }) => s.listingId === current.listingId) : [];

  return (
    <>
      {(kinds.length > 2 || areas.length > 1) && (
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {kinds.length > 2 && (
            <div role="radiogroup" aria-label="Listing type" className="flex w-fit gap-1 rounded-full border border-white/10 bg-white/5 p-1">
              {kinds.map((k) => (
                <button key={k.v} type="button" role="radio" aria-checked={kind === k.v} onClick={() => setKind(k.v)}
                  className={cn("rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-colors", kind === k.v ? "bg-white text-slate-900" : "text-slate-300 hover:text-white")}>{k.label}</button>
              ))}
            </div>
          )}
          {areas.length > 1 && (
            <div role="radiogroup" aria-label="Area" className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
              {["", ...areas].map((a) => (
                <button key={a || "all"} type="button" role="radio" aria-checked={area === a} onClick={() => setArea(a)}
                  className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium capitalize transition-colors",
                    area === a ? "border-blue-400 bg-blue-500/15 text-blue-200" : "border-white/10 text-slate-300 hover:border-white/30 hover:text-white")}>{a || "Everywhere"}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {count === 0 ? (
        <p className="py-16 text-center text-xs text-slate-400">No photos match. <button type="button" onClick={() => { setKind(""); setArea(""); }} className="text-blue-300 underline">Show all</button></p>
      ) : (
        <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4 [&>li]:mb-3">
          {shown.map((img, i) => (
            <li key={`${img.url}-${i}`} className="break-inside-avoid">
              <button type="button" onClick={() => setOpen(i)}
                className="group relative block w-full overflow-hidden rounded-2xl bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                <CdnImg src={img.url} w={420} alt="" priority={i < 4} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className={cn("w-full object-cover transition-transform duration-500 group-hover:scale-105", ["aspect-[4/5]", "aspect-square", "aspect-[4/3]", "aspect-[3/4]"][i % 4])} />
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/0 to-black/0 opacity-80 transition-opacity group-hover:opacity-100" />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-0.5 p-3 text-left">
                  <span className="sr-only">Open photo:</span>
                  {img.price ? <span className="text-xs font-semibold text-white">{naira(img.price)}<span className="font-normal text-white/70"> {PER[img.period ?? ""] ?? ""}</span></span> : null}
                  <span className="line-clamp-1 text-[11px] capitalize text-white/85">{img.title}</span>
                </span>
                <span className="pointer-events-none absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <Expand aria-hidden className="size-3.5" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent overlayClassName="bg-black/95 z-[100]" hideCloseButton
          className="z-[100] flex max-h-[95dvh] w-[calc(100vw-1rem)] max-w-6xl sm:max-w-6xl flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-slate-950 p-0 text-white shadow-none md:flex-row">
          <DialogTitle className="sr-only">{current?.title ?? "Photo"}</DialogTitle>
          <DialogDescription className="sr-only">Photo {(open ?? 0) + 1} of {count}. Use the arrow keys to move between photos.</DialogDescription>
          {current && (
            <>
              <Viewer key={current.url} img={current} onPrev={() => go(-1)} onNext={() => go(1)} many={count > 1} />
              <aside className="flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-t border-white/10 p-5 md:w-80 md:border-l md:border-t-0">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[11px] text-slate-400">{(open ?? 0) + 1} of {count}</span>
                  <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="rounded-full p-2 text-slate-300 hover:bg-white/10 hover:text-white">
                    <X aria-hidden className="size-5" />
                  </button>
                </div>
                <div className="flex flex-col gap-1.5">
                  {current.price ? <p className="text-xl font-semibold">{naira(current.price)}<span className="text-xs font-normal text-slate-400"> {PER[current.period ?? ""] ?? ""}</span></p> : null}
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold capitalize">
                    {current.title}{current.verified && <BadgeCheck aria-label="Verified listing" className="size-4 shrink-0 text-blue-400" />}
                  </h2>
                  {(current.area || current.state) && (
                    <p className="flex items-center gap-1 text-[11px] capitalize text-slate-400"><MapPin aria-hidden className="size-3.5" />{[current.area, current.state].filter(Boolean).join(", ")}</p>
                  )}
                </div>
                {(!!current.beds || !!current.baths) && (
                  <div className="flex gap-2 text-[11px] text-slate-300">
                    {!!current.beds && <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><BedDouble aria-hidden className="size-3.5" />{current.beds} bed{current.beds === 1 ? "" : "s"}</span>}
                    {!!current.baths && <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><Bath aria-hidden className="size-3.5" />{current.baths} bath{current.baths === 1 ? "" : "s"}</span>}
                  </div>
                )}
                {siblings.length > 1 && (
                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] text-slate-400">More photos of this home</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {siblings.map(({ s, i }) => (
                        <button key={s.url} type="button" onClick={() => setOpen(i)} aria-label={`Photo ${i + 1}`} aria-current={i === open ? "true" : undefined}
                          className={cn("aspect-square overflow-hidden rounded-lg ring-2 transition", i === open ? "ring-blue-400" : "ring-transparent opacity-70 hover:opacity-100")}>
                          <CdnImg src={s.url} w={80} alt="" className="size-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {current.href && (
                  <Link href={current.href} className="mt-auto flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-3 text-xs font-semibold text-white hover:bg-primary/90">
                    See this home<ArrowRight aria-hidden className="size-4" />
                  </Link>
                )}
              </aside>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The large photo, with arrows and swipe left/right on touch screens. */
function Viewer({ img, onPrev, onNext, many }: { img: GalleryImage; onPrev: () => void; onNext: () => void; many: boolean }) {
  const start = useRef<number | null>(null);
  return (
    <div className="relative flex min-h-[40vh] flex-1 items-center justify-center bg-black"
      onTouchStart={(e) => { start.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (start.current === null) return;
        const dx = e.changedTouches[0].clientX - start.current; start.current = null;
        if (Math.abs(dx) > 40) (dx < 0 ? onNext : onPrev)();
      }}>
      <CdnImg src={img.url} w={1080} priority alt={img.title} className="max-h-[60dvh] w-auto max-w-full object-contain md:max-h-[90dvh]" />
      {many && (
        <>
          <button type="button" onClick={onPrev} aria-label="Previous photo" className="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button type="button" onClick={onNext} aria-label="Next photo" className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </>
      )}
    </div>
  );
}
