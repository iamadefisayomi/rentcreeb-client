import { DEFAULT_SITE_CONFIG, type SiteConfig } from "@/lib/siteConfigShared";

const API = `${(process.env.RENTCREEB_API_URL || process.env.NEXT_PUBLIC_RENTCREEB_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://rentcreeb-backend-v1.onrender.com")).replace(/\/+$/, "")}/api/v1`;

/**
 * Website settings from the admin Control centre (backend GET /config → `site`). Cached for a minute by Next's data
 * cache, so pages stay static and pick up dashboard changes within about a minute. Backend unreachable → defaults.
 */
export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    const r = await fetch(`${API}/config`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return DEFAULT_SITE_CONFIG;
    const s = (await r.json())?.site;
    if (!s || typeof s !== "object") return DEFAULT_SITE_CONFIG;
    return {
      announcement: s.announcement?.message ? s.announcement : null,
      waitlistPopup: s.waitlistPopup !== false,
      hiddenPages: Array.isArray(s.hiddenPages) ? s.hiddenPages.filter((p: unknown) => typeof p === "string") : [],
      contact: { ...DEFAULT_SITE_CONFIG.contact, ...(s.contact ?? {}) },
      socials: s.socials && typeof s.socials === "object" ? s.socials : {},
      iosUrl: s.iosUrl || null,
      androidUrl: s.androidUrl || null,
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}
