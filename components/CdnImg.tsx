/* eslint-disable @next/next/no-img-element */
import type { ImgHTMLAttributes } from "react";
import { imgSrcSet, imgUrl } from "@/lib/img";

/**
 * A listing / profile photo from the CDN, served at the size it's drawn: a srcset the browser picks from, lazy
 * loading below the fold, and decoding off the main thread. Pass `priority` for the first photo on a page.
 */
type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src?: string | null;
  /** Widest it's ever drawn, in CSS px (e.g. 400 for a card, 1200 for a hero). */
  w: number;
  priority?: boolean;
};
export default function CdnImg({ src, w, priority, sizes, loading, decoding, alt = "", ...rest }: Props) {
  if (!src) return null;
  const srcSet = imgSrcSet(src, w);
  return (
    <img
      src={imgUrl(src, Math.min(w * 2, 1440)) ?? src}
      srcSet={srcSet}
      sizes={srcSet ? sizes ?? `(max-width: ${w}px) 100vw, ${w}px` : undefined}
      loading={loading ?? (priority ? "eager" : "lazy")}
      decoding={decoding ?? "async"}
      fetchPriority={priority ? "high" : undefined}
      alt={alt}
      {...rest}
    />
  );
}
