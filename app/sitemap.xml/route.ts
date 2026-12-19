import { abs } from "@/lib/seo";
import { indexXml, sitemapEntries, SITEMAPS, xmlResponse } from "@/lib/sitemaps";

/** /sitemap.xml: index of the section sitemaps (empty ones are left out). Rebuilt at most once an hour. */
export const revalidate = 3600;

export async function GET() {
  const parts = await Promise.all(SITEMAPS.map(async (name) => {
    const entries = await sitemapEntries(name);
    const lastmod = entries.map((e) => e.lastmod).filter(Boolean).sort().pop();
    return entries.length ? { loc: abs(`/sitemaps/${name}.xml`), lastmod } : null;
  }));
  return xmlResponse(indexXml(parts.filter((p): p is NonNullable<typeof p> => !!p)));
}
