import type { MetadataRoute } from "next";
import { getSiteConfig } from "@/lib/siteConfig";
import { isHiddenHref } from "@/lib/siteConfigShared";
import { propertyPath } from "@/lib/listingUrl";
import { getOpenRoles } from "@/lib/careers";

/**
 * /sitemap.xml: the public pages plus approved listings from the API. Rebuilt at most once an hour.
 * Pages hidden in the admin Control centre are left out. If the API is down, the static pages are still listed.
 */
export const revalidate = 3600;

const SITE = "https://www.rentcreeb.com";
const API = `${(process.env.RENTCREEB_API_URL || process.env.NEXT_PUBLIC_RENTCREEB_API_URL || "https://rentcreeb-backend-v1.onrender.com").replace(/\/+$/, "")}/api/v1`;

const STATIC: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/for-rent", priority: 0.9, changeFrequency: "daily" },
  { path: "/for-sale", priority: 0.8, changeFrequency: "daily" },
  { path: "/short-let", priority: 0.8, changeFrequency: "daily" },
  { path: "/stays", priority: 0.8, changeFrequency: "daily" },
  { path: "/co-tenancy", priority: 0.7, changeFrequency: "daily" },
  { path: "/artisans", priority: 0.7, changeFrequency: "weekly" },
  { path: "/mobile-app", priority: 0.8, changeFrequency: "monthly" },
  { path: "/app-demo", priority: 0.6, changeFrequency: "monthly" },
  { path: "/rentkeepa", priority: 0.7, changeFrequency: "monthly" },
  { path: "/agents", priority: 0.6, changeFrequency: "monthly" },
  { path: "/services", priority: 0.6, changeFrequency: "monthly" },
  { path: "/partners", priority: 0.5, changeFrequency: "monthly" },
  { path: "/map", priority: 0.5, changeFrequency: "weekly" },
  { path: "/compare", priority: 0.4, changeFrequency: "monthly" },
  { path: "/home", priority: 0.5, changeFrequency: "monthly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/gallery", priority: 0.3, changeFrequency: "monthly" },
  { path: "/careers", priority: 0.3, changeFrequency: "monthly" },
  { path: "/legal", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
];

type Listing = {
  id: string; slug?: string | null; updated_at?: string | null; created_at?: string | null;
  title?: string | null; area?: string | null; city?: string | null; web_details?: { city?: string | null } | null;
};

async function listings(): Promise<Listing[]> {
  const out: Listing[] = [];
  for (let page = 1; page <= 20; page++) { // up to 1,000 listings; the API caps a page at 50
    try {
      const r = await fetch(`${API}/properties?limit=50&page=${page}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) break;
      const rows: Listing[] = (await r.json())?.properties ?? [];
      out.push(...rows.filter((p) => p && typeof p.id === "string"));
      if (rows.length < 50) break;
    } catch { break; }
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, props, roles] = await Promise.all([getSiteConfig(), listings(), getOpenRoles()]);
  const now = new Date();
  const pages = STATIC.filter((p) => !isHiddenHref(p.path, site.hiddenPages)).map((p) => ({
    url: `${SITE}${p.path === "/" ? "" : p.path}`, lastModified: now, changeFrequency: p.changeFrequency, priority: p.priority,
  }));
  const homes = props.map((p) => ({
    url: `${SITE}${propertyPath({ id: p.id, title: p.title, city: p.web_details?.city ?? p.area ?? p.city })}`,
    lastModified: new Date(p.updated_at || p.created_at || now),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  // Open roles (only while /careers isn't hidden).
  const jobs = isHiddenHref("/careers", site.hiddenPages) ? [] : roles.map((r) => ({
    url: `${SITE}/careers/${r.id}`, lastModified: new Date(r.postedAt || now), changeFrequency: "weekly" as const, priority: 0.5,
  }));
  return [...pages, ...homes, ...jobs];
}
