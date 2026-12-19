import { sitemapEntries, SITEMAPS, urlsetXml, xmlResponse } from "@/lib/sitemaps";

export const revalidate = 3600;

/** /sitemaps/pages.xml, listings.xml, locations.xml, guides.xml. Any other name is a 404. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const key = name.replace(/\.xml$/, "") as (typeof SITEMAPS)[number];
  if (!name.endsWith(".xml") || !SITEMAPS.includes(key)) return new Response("Not found", { status: 404 });
  return xmlResponse(urlsetXml(await sitemapEntries(key)));
}
