/**
 * Photos at the size they're shown. Unsplash (sample listings) resizes and serves WebP/AVIF on request. RentCreeb's
 * Bunny CDN resizes when Bunny Optimizer is on for the pull zone; until then the width is ignored and the stored
 * file (already a WebP of at most 1080px for new uploads) is served, so asking is harmless.
 */
export const IMG_WIDTHS = [320, 480, 640, 828, 1080, 1440] as const;

export function imgUrl(src: string | null | undefined, width?: number): string | undefined {
  if (!src) return undefined;
  if (!width || !src.startsWith("https://")) return src;
  try {
    const u = new URL(src);
    if (u.hostname === "images.unsplash.com") {
      u.searchParams.set("w", String(width)); u.searchParams.set("q", "70"); u.searchParams.set("auto", "format"); u.searchParams.set("fit", "max");
      return u.toString();
    }
    // Signed private links (chat photos) are left alone: extra parameters would break the signature.
    const signed = u.searchParams.has("token") || u.searchParams.has("expires");
    if (/\.b-cdn\.net$/.test(u.hostname) && !signed && !/\.(mp4|mov|m4v|webm|pdf)$/i.test(u.pathname)) {
      u.searchParams.set("width", String(width)); u.searchParams.set("quality", "75");
      return u.toString();
    }
  } catch { /* not a URL we can size */ }
  return src;
}

/** srcset for a photo drawn at most `maxWidth` CSS px wide (×2 for sharp screens). Empty when the host can't resize. */
export function imgSrcSet(src: string | null | undefined, maxWidth: number): string | undefined {
  if (!src || imgUrl(src, 320) === src) return undefined;
  const top = Math.min(maxWidth * 2, 1440);
  const ws = IMG_WIDTHS.filter((w) => w <= top);
  if (!ws.length || ws[ws.length - 1] < top) ws.push(IMG_WIDTHS.find((w) => w >= top) ?? 1440);
  return ws.map((w) => `${imgUrl(src, w)} ${w}w`).join(", ");
}

/**
 * next/image loader for RentCreeb CDN photos: the browser still gets a proper srcset, but each size comes straight
 * from the CDN (no Vercel image optimisation, which only added a slow first load for photos that are already WebP).
 */
export const cdnLoader = ({ src, width }: { src: string; width: number; quality?: number }) => {
  const sized = imgUrl(src, width) ?? src;
  // next/image wants every size to be a distinct URL; Bunny ignores the parameter until Optimizer is on.
  return sized === src ? `${src}${src.includes("?") ? "&" : "?"}width=${width}` : sized;
};
