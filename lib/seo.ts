import { cache } from "react";
import type { Metadata } from "next";
import { api } from "@/lib/backend";

/** One hostname for search engines: https://www.rentcreeb.com (the apex and http redirect here). */
export const SITE = "https://www.rentcreeb.com";
export const BRAND = "RentCreeb";
export const abs = (path: string) => (path.startsWith("http") ? path : `${SITE}${path === "/" ? "" : path}`);

export type SeoSettings = {
  indexThreshold: number; organizationSameAs: string[]; gscVerification: string | null; bingVerification: string | null;
  ga4Id: string | null; extraDisallow: string[]; homeTitle: string | null; homeDescription: string | null;
};
export type SeoPage = { path: string; title: string | null; description: string | null; og_image: string | null; noindex: boolean; intro: string | null };
export type SeoRedirect = { from_path: string; to_path: string | null; status: 301 | 302 | 410 };
const DEFAULTS: SeoSettings = { indexThreshold: 3, organizationSameAs: [], gscVerification: null, bingVerification: null, ga4Id: null, extraDisallow: [], homeTitle: null, homeDescription: null };

/** Admin SEO settings, page overrides and redirects. Cached for a minute; the site still works when the API is down. */
export const getSeoConfig = cache(async (): Promise<{ settings: SeoSettings; pages: SeoPage[]; redirects: SeoRedirect[] }> => {
  try {
    const j = await api<{ settings: SeoSettings; pages: SeoPage[]; redirects: SeoRedirect[] }>("/seo/config", { revalidate: 60 });
    return { settings: { ...DEFAULTS, ...j.settings }, pages: j.pages ?? [], redirects: j.redirects ?? [] };
  } catch { return { settings: DEFAULTS, pages: [], redirects: [] }; }
});
export const pageOverride = async (path: string) => (await getSeoConfig()).pages.find((p) => p.path === path) ?? null;

export type InvListing = { id: string; title: string; city: string | null; listedIn: string; type: string; state: string | null; area: string | null; beds: number | null; updatedAt: string; images: string[] };
export type Facet = { listedIn: string; type: string | null; beds: number | null; state: string | null; area: string | null; count: number; minKobo: number; medianKobo: number; maxKobo: number; lastmod: string };

/** Listings that may be indexed and the counts behind landing pages (genuine, live, non-sample inventory only). */
export const getInventory = cache(async (): Promise<{ listings: InvListing[]; facets: Facet[]; ok: boolean }> => {
  try {
    const j = await api<{ listings: InvListing[]; facets: Facet[] }>("/seo/inventory", { revalidate: 600 });
    return { listings: j.listings ?? [], facets: j.facets ?? [], ok: true };
  } catch { return { listings: [], facets: [], ok: false }; }
});

/**
 * Metadata for one indexable page: unique title and description, canonical address, Open Graph and X card.
 * Admin overrides (Admin → SEO → Pages) win over the page's own text.
 */
export async function buildMetadata(m: {
  path: string; title: string; description: string; image?: string | null; imageAlt?: string; noindex?: boolean; absoluteTitle?: boolean; type?: "website" | "article";
  publishedTime?: string; modifiedTime?: string;
}): Promise<Metadata> {
  const o = await pageOverride(m.path);
  const title = o?.title ?? m.title;
  const description = (o?.description ?? m.description).replace(/\s+/g, " ").trim().slice(0, 300);
  const image = o?.og_image ?? m.image ?? "/og-image.jpg";
  const noindex = m.noindex || o?.noindex;
  return {
    title: m.absoluteTitle || o?.title ? { absolute: title.includes(BRAND) ? title : `${title} | ${BRAND}` } : title,
    description,
    alternates: { canonical: m.path },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: m.path, type: m.type ?? "website", siteName: BRAND, locale: "en_NG",
      images: [{ url: image, alt: m.imageAlt ?? title }], ...(m.publishedTime ? { publishedTime: m.publishedTime, modifiedTime: m.modifiedTime } : {}) },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Pages that must never appear in search (accounts, payments, private links): noindex, and not followed. */
export const PRIVATE: Metadata = { robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };

export const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
