import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Photos on RentCreeb's CDN are already WebP (≤1080px) from the backend, so they are served straight from the CDN
 * (next/image with `loader={cdnLoader}` from lib/img). Re-optimising them on Vercel only added a slow first load.
 */
export const isCdnImage = (src?: unknown) => typeof src === "string" && /^https:\/\/[^/]*\.b-cdn\.net\//.test(src);
