"use client";

import { useEffect } from "react";
import { track, type TrackProps } from "@/lib/track";

/** Records one analytics event when a page shows (e.g. a payment success page). `once` stops refreshes double-counting. */
export default function TrackOnMount({ name, props, once }: { name: string; props?: TrackProps; once?: string }) {
  useEffect(() => {
    const key = once ? `rc_tracked:${name}:${once}` : null;
    try { if (key && sessionStorage.getItem(key)) return; if (key) sessionStorage.setItem(key, "1"); } catch { /* private mode */ }
    // Let the tracker attach first on a fresh page load.
    const t = setTimeout(() => track(name, props), 300);
    return () => clearTimeout(t);
  }, [name, once]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
