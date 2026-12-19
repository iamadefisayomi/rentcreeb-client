import type { MetadataRoute } from "next";
import { getSeoConfig, SITE } from "@/lib/seo";

/**
 * /robots.txt. Only machine endpoints are blocked. Private pages (accounts, payments, signing links) stay crawlable on
 * purpose: they carry a noindex tag, and Google can only see that tag on pages it is allowed to fetch.
 */
export const revalidate = 3600;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { settings } = await getSeoConfig();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", ...settings.extraDisallow] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
