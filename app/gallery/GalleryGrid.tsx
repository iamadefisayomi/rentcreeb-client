"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { GalleryImage } from "@/actions/properties";
import CdnImg from "@/components/CdnImg";

/** Photo grid with a single shared lightbox (arrow keys / buttons to move, link to the listing). */
export default function GalleryGrid({ images }: { images: GalleryImage[] }) {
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

  if (!count) return <p className="text-slate-400 text-sm py-20">No photos yet. Check back soon.</p>;
  const current = open === null ? null : images[open];

  return (
    <>
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1 px-1">
        {images.map((img, i) => (
          <button
            key={`${img.url}-${i}`}
            type="button"
            onClick={() => setOpen(i)}
            className="group relative aspect-square overflow-hidden rounded-lg md:rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`Open photo: ${img.title}`}
          >
            <img
              src={img.url}
              alt={img.title}
              loading={i < 10 ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-left text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 line-clamp-1">
              {img.title}
            </span>
          </button>
        ))}
      </div>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent
          overlayClassName="bg-black/95 z-[100]"
          hideCloseButton
          className="z-[100] w-full sm:max-w-4xl border-0 bg-transparent p-0 shadow-none"
        >
          <DialogTitle className="sr-only">{current?.title ?? "Photo"}</DialogTitle>
          {current && (
            <div className="relative flex flex-col items-center gap-3">
              <CdnImg w={1440} src={current.url} alt={current.title} className="max-h-[75vh] w-auto max-w-full rounded-lg object-contain" />
              <div className="flex w-full items-center justify-between gap-3 px-1 text-white">
                <p className="text-sm line-clamp-1">{current.title}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-400">{(open ?? 0) + 1} / {count}</span>
                  {current.href && (
                    <Link href={current.href} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20">
                      View listing <ExternalLink className="size-3" />
                    </Link>
                  )}
                </div>
              </div>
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
