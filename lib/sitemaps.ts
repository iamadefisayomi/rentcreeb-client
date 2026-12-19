import { getSiteConfig } from "@/lib/siteConfig";
import { isHiddenHref } from "@/lib/siteConfigShared";
import { propertyPath } from "@/lib/listingUrl";
import { getOpenRoles } from "@/lib/careers";
import { abs, getInventory, getSeoConfig } from "@/lib/seo";
import { listingPath, typeByValue, type ListedIn } from "@/lib/seoPaths";
import { getGuides } from "@/lib/guides";

/**
 * XML sitemaps: only canonical, indexable addresses. lastmod is a real content date (listing or guide updated) and
 * is left out where there is none, rather than claiming "today" for unchanged pages.
 */
export type Entry = { loc: string; lastmod?: string; images?: string[] };
export const SITEMAPS = ["pages", "listings", "locations", "guides"] as const;

/** Indexable public pages. /mobile-app is the homepage's twin (canonical /) and /compare is noindex, so neither is listed. */
const PAGES = ["/", "/for-rent", "/for-sale", "/short-let", "/stays", "/co-tenancy", "/artisans", "/rentkeepa", "/agents", "/services", "/partners", "/map",
  "/home", "/app-demo", "/about", "/contact", "/faq", "/gallery", "/careers", "/legal", "/tools/yield-calculator", "/privacy", "/terms"];

export async function sitemapEntries(name: (typeof SITEMAPS)[number]): Promise<Entry[]> {
  const [site, { settings, pages: overrides }] = await Promise.all([getSiteConfig(), getSeoConfig()]);
  const hidden = (p: string) => isHiddenHref(p, site.hiddenPages) || overrides.some((o) => o.noindex && o.path === p);
  if (name === "pages") {
    const roles = isHiddenHref("/careers", site.hiddenPages) ? [] : await getOpenRoles();
    const guides = await getGuides();
    return [
      ...PAGES.filter((p) => !hidden(p)).map((p) => ({ loc: abs(p) })),
      ...(guides.length ? [{ loc: abs("/guides"), lastmod: guides[0].updated_at }] : []),
      ...roles.map((r) => ({ loc: abs(`/careers/${r.id}`), lastmod: r.postedAt || undefined })),
    ];
  }
  if (name === "listings") {
    const { listings } = await getInventory();
    return listings.map((p) => ({ loc: abs(propertyPath({ id: p.id, title: p.title, city: p.city ?? p.area })), lastmod: p.updatedAt, images: p.images }));
  }
  if (name === "locations") {
    const { facets } = await getInventory();
    return facets.filter((f) => (f.state || f.type) && f.count >= settings.indexThreshold)
      .map((f) => ({ loc: abs(listingPath({ listedIn: f.listedIn as ListedIn, type: typeByValue(f.type), beds: f.beds, state: f.state, area: f.area })), lastmod: f.lastmod }))
      .filter((e) => !hidden(e.loc.replace(/^https:\/\/[^/]+/, "")));
  }
  const guides = await getGuides();
  return guides.filter((g) => !g.noindex && !g.canonical_url).map((g) => ({ loc: abs(`/guides/${g.slug}`), lastmod: g.updated_at, images: g.cover_url ? [g.cover_url] : [] }));
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const day = (d?: string) => { const t = d ? Date.parse(d) : NaN; return Number.isFinite(t) ? new Date(t).toISOString() : null; };

export function urlsetXml(entries: Entry[]) {
  const body = entries.map((e) => {
    const lm = day(e.lastmod);
    const imgs = (e.images ?? []).filter((u) => /^https:\/\//.test(u)).slice(0, 10).map((u) => `<image:image><image:loc>${esc(u)}</image:loc></image:image>`).join("");
    return `<url><loc>${esc(e.loc)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}${imgs}</url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
}
export function indexXml(items: { loc: string; lastmod?: string }[]) {
  const body = items.map((i) => { const lm = day(i.lastmod); return `<sitemap><loc>${esc(i.loc)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}</sitemap>`; }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}
export const xmlResponse = (xml: string) => new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" } });
