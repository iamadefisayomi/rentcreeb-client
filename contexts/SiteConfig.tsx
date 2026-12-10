"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_STORE_URL, PLAY_STORE_URL } from "@/constants";
import { DEFAULT_SITE_CONFIG, type SiteConfig } from "@/lib/siteConfigShared";

export { isHiddenHref, type SiteConfig } from "@/lib/siteConfigShared";

/**
 * Website settings from the admin dashboard (Control centre → Website / App updates), read from the backend's
 * public /config by the root layout (lib/siteConfig.ts) and shared with client components here.
 * Anything left empty in the dashboard falls back to the site's built-in value.
 */
const Ctx = createContext<SiteConfig>(DEFAULT_SITE_CONFIG);
export const useSiteConfig = () => useContext(Ctx);

export function SiteConfigProvider({ value, children }: { value: SiteConfig; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Store links: the dashboard's first, then the build-time env values. Empty means "Coming soon". */
export function useStoreUrls() {
  const c = useSiteConfig();
  return { ios: c.iosUrl || APP_STORE_URL, android: c.androidUrl || PLAY_STORE_URL };
}

const TONES = {
  info: "bg-primary text-white",
  warning: "bg-amber-400 text-slate-900",
  success: "bg-emerald-600 text-white",
};

/** The strip across the top of every page (Control centre → Website → Announcement bar). Dismissible per message. */
export function SiteAnnouncement() {
  const { announcement: a } = useSiteConfig();
  const [hidden, setHidden] = useState<string | null>(null);
  if (!a || hidden === a.message) return null;
  const external = !!a.linkUrl && /^https?:\/\//.test(a.linkUrl);
  return (
    <div role="status" className={cn("relative w-full px-10 py-2 text-center text-xs font-medium", TONES[a.tone] ?? TONES.info)}>
      <span>{a.message}</span>
      {a.linkUrl ? (
        external
          ? <a href={a.linkUrl} target="_blank" rel="noopener noreferrer" className="ml-2 underline underline-offset-2">{a.linkLabel || "Learn more"}</a>
          : <Link href={a.linkUrl} className="ml-2 underline underline-offset-2">{a.linkLabel || "Learn more"}</Link>
      ) : null}
      <button type="button" onClick={() => setHidden(a.message)} aria-label="Dismiss announcement" className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 opacity-80 hover:opacity-100">
        <X className="size-3.5" />
      </button>
    </div>
  );
}
