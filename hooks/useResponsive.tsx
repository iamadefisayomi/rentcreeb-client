"use client";

import { useSyncExternalStore } from "react";

/** "mobile" at or below `maxMobile` px (default 768), else "desktop". SSR assumes desktop. */
export default function useResponsive(maxMobile = 768): "mobile" | "desktop" {
  const query = `(max-width: ${maxMobile}px)`;
  return useSyncExternalStore(
    (callback) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener("change", callback);
      return () => mediaQuery.removeEventListener("change", callback);
    },
    () => (window.matchMedia(query).matches ? "mobile" : "desktop"),
    () => "desktop",
  );
}
