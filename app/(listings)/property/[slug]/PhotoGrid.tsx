"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import CdnImg from "@/components/CdnImg";

/** 3×3 photo grid (the 9th tile shows "+N" when there are more) with a lightbox for every photo. */
export default function PhotoGrid({ images, title }: { images: string[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const count = images.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + count) % count)), [count]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  if (!count) return null;
  const tiles = images.slice(0, 9);
  const more = count - tiles.length;

  return (
    <>
      <div className="grid w-full grid-cols-3 gap-2.5">
        {tiles.map((src, i) => {
          const isLastWithMore = more > 0 && i === tiles.length - 1;
          return (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={isLastWithMore ? `Show all ${count} photos` : `Open photo ${i + 1} of ${count}`}
              className="group relative aspect-square overflow-hidden rounded-xl bg-[#edefff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <CdnImg w={900} src={src} alt={`${title}, photo ${i + 1}`} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              {isLastWithMore && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-lg font-medium text-white">+{more + 1}</span>
              )}
            </button>
          );
        })}
      </div>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent hideCloseButton overlayClassName="bg-black/95 z-[100]" className="z-[100] w-full border-0 bg-transparent p-0 shadow-none sm:max-w-4xl">
          <DialogTitle className="sr-only">{title} photos</DialogTitle>
          {open !== null && (
            <div className="relative flex flex-col items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <CdnImg w={1440} src={images[open]} alt={`${title}, photo ${open + 1}`} className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain" />
              <span className="text-xs text-slate-300">{open + 1} / {count}</span>
              {count > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70">
                    <ChevronLeft className="size-5" />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70">
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute -top-10 right-0 rounded-full p-2 text-white hover:bg-white/10">
                <X className="size-5" />
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
