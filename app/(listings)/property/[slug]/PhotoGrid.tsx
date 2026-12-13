"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Grid3X3, Home, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import CdnImg from "@/components/CdnImg";
import { cn } from "@/lib/utils";

/**
 * Listing photos: one large photo and four smaller ones (desktop), a swipeable strip on phones, and a viewer with
 * thumbnails for every photo. Only the first photo loads eagerly.
 */
export default function PhotoGrid({ images, title, badges }: { images: string[]; title: string; badges?: React.ReactNode }) {
  const [open, setOpen] = useState<number | null>(null);
  const count = images.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + count) % count)), [count]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  if (!count) {
    return (
      <div className="relative flex h-56 w-full flex-col items-center justify-center gap-2 rounded-3xl bg-gradient-to-br from-slate-100 to-blue-50 text-slate-400 md:h-80">
        <Home aria-hidden className="size-10" /><span className="text-xs">No photos yet</span>
        {badges && <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">{badges}</div>}
      </div>
    );
  }

  const side = images.slice(1, 5);
  return (
    <>
      <div className="relative w-full">
        {/* Phones: swipe through */}
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-3xl [scrollbar-width:none] md:hidden">
          {images.slice(0, 10).map((src, i) => (
            <button key={`${src}-${i}`} type="button" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${count}`}
              className="relative aspect-[4/3] w-[88%] shrink-0 snap-center overflow-hidden rounded-3xl bg-slate-100 first:w-full">
              <CdnImg w={640} src={src} priority={i === 0} alt={`${title}, photo ${i + 1}`} className="size-full object-cover" />
            </button>
          ))}
        </div>

        {/* Desktop: mosaic */}
        <div className={cn("hidden h-[460px] gap-2 overflow-hidden rounded-3xl md:grid", side.length ? "grid-cols-4 grid-rows-2" : "grid-cols-1")}>
          <button type="button" onClick={() => setOpen(0)} aria-label={`Open photo 1 of ${count}`}
            className={cn("group relative overflow-hidden bg-slate-100", side.length ? (side.length > 2 ? "col-span-2 row-span-2" : "col-span-3 row-span-2") : "")}>
            <CdnImg w={1000} src={images[0]} priority alt={`${title}, photo 1`} sizes="(max-width: 1280px) 50vw, 640px" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          </button>
          {side.map((src, n) => (
            <button key={`${src}-${n}`} type="button" onClick={() => setOpen(n + 1)} aria-label={`Open photo ${n + 2} of ${count}`}
              className={cn("group relative overflow-hidden bg-slate-100", side.length <= 2 && "row-span-1", side.length === 1 && "row-span-2", side.length === 3 && n === 2 && "col-span-2")}>
              <CdnImg w={480} src={src} alt={`${title}, photo ${n + 2}`} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
            </button>
          ))}
        </div>

        {badges && <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-1.5">{badges}</div>}
        {count > 1 && (
          <button type="button" onClick={() => setOpen(0)}
            className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-[11px] font-semibold text-slate-900 shadow-lg hover:bg-white">
            <Grid3X3 aria-hidden className="size-3.5" />Show all {count} photos
          </button>
        )}
      </div>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent hideCloseButton overlayClassName="bg-black/95 z-[100]"
          className="z-[100] flex h-[100dvh] w-screen max-w-none flex-col gap-0 border-0 bg-transparent p-0 shadow-none sm:max-w-none">
          <DialogTitle className="sr-only">{title} photos</DialogTitle>
          <DialogDescription className="sr-only">Use the arrow keys or swipe to move between photos.</DialogDescription>
          {open !== null && <Viewer images={images} title={title} index={open} setIndex={setOpen} go={go} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Viewer({ images, title, index, setIndex, go }: { images: string[]; title: string; index: number; setIndex: (i: number | null) => void; go: (d: number) => void }) {
  const start = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement | null>(null);
  useEffect(() => { strip.current?.querySelector(`[data-i="${index}"]`)?.scrollIntoView({ block: "nearest", inline: "center" }); }, [index]);
  const count = images.length;
  return (
    <div className="flex size-full flex-col text-white">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-xs text-slate-300">{index + 1} / {count}</span>
        <button type="button" onClick={() => setIndex(null)} aria-label="Close photos" className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs hover:bg-white/10">
          <X aria-hidden className="size-4" />Close
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2"
        onTouchStart={(e) => { start.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (start.current === null) return; const dx = e.changedTouches[0].clientX - start.current; start.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); }}>
        <CdnImg key={images[index]} w={1440} priority src={images[index]} alt={`${title}, photo ${index + 1}`} sizes="100vw" className="max-h-full w-auto max-w-full rounded-lg object-contain" />
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:flex">
              <ChevronLeft aria-hidden className="size-6" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:flex">
              <ChevronRight aria-hidden className="size-6" />
            </button>
          </>
        )}
      </div>
      {count > 1 && (
        <div ref={strip} className="flex justify-start gap-1.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:justify-center">
          {images.map((src, i) => (
            <button key={`${src}-${i}`} data-i={i} type="button" onClick={() => setIndex(i)} aria-label={`Photo ${i + 1}`} aria-current={i === index ? "true" : undefined}
              className={cn("size-14 shrink-0 overflow-hidden rounded-lg ring-2 transition", i === index ? "ring-white" : "ring-transparent opacity-50 hover:opacity-90")}>
              <CdnImg w={64} src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
