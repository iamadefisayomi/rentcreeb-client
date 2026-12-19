# 2. Technical SEO implementation

## Metadata service
`lib/seo.ts`, through `buildMetadata({ path, title, description, image, noindex, … })`, gives every page:
- the canonical URL (`https://www.rentcreeb.com` + path)
- Open Graph and Twitter tags
- robots rules
- admin overrides from `seo_pages`, cached 60 s

The root layout template is `%s | RentCreeb`. The doubled brand suffix is gone from 30 page titles. Long titles that already name the brand use `title.absolute`.

## Indexability rules
| Page | Rule |
|---|---|
| Property | Indexed only if approved, public, availability not paused, not `seo_exclude`, and not owned by a demo account. Decided by the backend `listingIndexability()` and also used by the sitemap, so the two can never disagree (a regression test covers this). |
| Location/category page | Indexed only with ≥ `indexThreshold` (default 3) live listings; otherwise `noindex, follow` |
| Filtered or sorted listing view | `noindex, follow`; canonical to the clean page |
| Pagination | `?page=N` is self-canonical and indexable; title gets "(page N)" |
| Private pages (dashboard, messages, payment, transaction, inspection success, signing links `/d` `/g` `/s`, applications, auth error) | `noindex, nofollow` |
| Sign-in, sign-up, reset, compare, maintenance | `noindex, follow` |
| Guides index | noindex until the first guide is published |

## Status codes
- Unknown listing address shapes → **404** (`parseListingPath` allows at most 3 segments and checks each one).
- Unknown guide, sitemap name or property → 404.
- Admin redirects (proxy.ts): 301/302 to internal paths only. **410** for pages removed for good.
- Apex → www is still **307**. Fix: Vercel → Domains → `rentcreeb.com` → redirect to www, choose **308 Permanent**.

## robots.txt
`Allow: /`. Blocks only `/api/` and `/admin` plus any `extraDisallow` set in Admin. Pages kept out of search are crawlable on purpose, so Google can read their noindex tags.

## Sitemaps
`/sitemap.xml` is an index of these files (empty ones are left out):
- `/sitemaps/pages.xml`
- `listings.xml` (with up to 10 images each)
- `locations.xml` (only pages that pass the threshold)
- `guides.xml`

`lastmod` is the real content date, or left out. They are rebuilt at most once an hour.

## Rendering
Listing, landing, property and guide pages render on the server, so headings, prices and links are in the HTML. The listings layout receives its heading, intro and breadcrumbs from the server; there is no cookie-based metadata any more.

## Security
- JSON-LD escapes `<`, U+2028 and U+2029.
- Guide Markdown builds React elements (no raw HTML), and links are limited to site paths and https.
- Redirects are internal only and checked on both the server and the edge. They cannot touch `/`, `/api`, `/dashboard`, auth or admin. Self-redirects and chains are refused.
- Guide cover images are limited to RentCreeb media hosts.
- The SEO admin routes are for full admins only and every change is written to the audit log.

## Files
- **Website:**
  - `lib/seo.ts`, `lib/seoPaths.ts`, `lib/sitemaps.ts`, `lib/guides.ts`, `lib/markdown.tsx`
  - `components/JsonLd.tsx`, `components/GoogleAnalytics.tsx`
  - `app/(listings)/landing.tsx`, `app/(listings)/*/[[...all]]/{layout,page}.tsx`
  - `app/robots.ts`, `app/sitemap.xml/route.ts`, `app/sitemaps/[name]/route.ts`
  - `app/guides/**`
  - `proxy.ts`
- **Backend:**
  - `supabase/migrations/067_seo.sql`
  - `src/services/seo.ts`, `src/services/searchConsole.ts`
  - `src/routes/seo.routes.ts`, `src/routes/admin/seo.ts`
  - `admin/admin.js` (SEO page)
