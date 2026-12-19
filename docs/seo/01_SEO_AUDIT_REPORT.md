# 1. SEO audit report (baseline, 2026-12-19)

Audit taken before any SEO change. Each figure gives its source. "Measured" means a check ran against the live site or the database; nothing is estimated.

## Inventory (measured, live database)
| | Count |
|---|---|
| Properties in the database | 28 |
| Approved | 22 |
| Approved and public | 22 |
| Owned by demo `@rentcreeb.test` accounts (sample data) | 18 |
| Real, public listings with availability confirmed (indexable) | **1** |
| All live listings | Lagos, for rent |

**Biggest single finding:** the sitemap listed sample listings as if they were real homes. Most of what search engines could see was demo data.

## Technical findings (measured on www.rentcreeb.com)
| Area | Finding | Severity |
|---|---|---|
| Listing pages | Metadata built from the visitor's search **cookie**: crawlers always saw "…for Rent in Nigeria"; no canonical | High |
| Crawl traps | `/for-rent/garbage/path` answered **200** (endless indexable addresses) | High |
| Filters | Every `?min=…&bedrooms=…` variant was indexable with no canonical (duplicate content) | High |
| Canonicals | Only `/`, `/mobile-app` and property pages had one | High |
| Titles | Brand repeated: "X \| RentCreeb \| RentCreeb® - Your Trusted Home Rental Partner" | Medium |
| Structured data | JSON-LD only on careers job pages | Medium |
| robots.txt | Blocked `/signin`, `/signup` and `/reset`, so Google could not see their noindex tags | Medium |
| Sitemap | Included `/mobile-app` (canonical to `/`); `lastmod` = build time for unchanged pages | Medium |
| Private pages | Dashboard, messages, transaction and inspection success pages had no noindex | Medium |
| Redirects | Apex → www is **307** (should be 308/301): a Vercel domain setting | Low |
| http → https | 308 ✔ | – |
| Missing property | 404 ✔ | – |
| Analytics | First-party analytics already classify "Organic search" and record Web Vitals and 404s ✔; no GA4 or Search Console verification | Info |
| Content | No blog or guides | Info |

## Performance (real users, first-party Web Vitals, p75, 30 days)
| Metric | Desktop | Mobile | Google "good" |
|---|---|---|---|
| LCP | 3164 ms | 3056 ms | ≤ 2500 ms (**needs work**) |
| INP | 128 ms | 80 ms | ≤ 200 ms ✔ |
| CLS | 0.006 | 0.170 (3 samples only) | ≤ 0.1 |
| FCP | 1916 ms | 2706 ms | ≤ 1800 ms |
| TTFB | 291 ms | 813 ms | ≤ 800 ms |

Lab runs from Lighthouse failed locally (NO_NAVSTART), and the keyless PageSpeed quota was used up (429), so the field data above is the evidence. Earlier Lighthouse SEO score: 100; accessibility: 92.

## Traffic (first-party analytics, 30 days)
891 page views, 43 from organic search. Search Console is not connected, so impressions, positions and queries are **unknown**.

## Priorities
1. Keep sample data and unavailable listings out of search.
2. Remove crawl traps and duplicate filter URLs.
3. Give every page server-rendered, page-specific metadata and canonicals.
4. Add sitemaps with real `lastmod`, structured data and noindex on private pages.
5. Connect Search Console to get real search data.
6. Grow real inventory: until there are enough live listings, location pages stay out of the index by design.
