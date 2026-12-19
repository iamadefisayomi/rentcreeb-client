# 10. SEO test results (2026-12-19)

All results below come from runs on 2026-12-19:
- **Local runs:** a production build of the website (`next build` + `next start`) against the backend app served locally on the live database (read-only, scheduler off).
- **Production checks:** run after deploy, with the same script.

| Suite | Command | Result |
|---|---|---|
| Website address rules | `npm run test:seo` | **5/5 pass** |
| Backend SEO rules (indexability, slugs, facets) | `npx tsx --test tests/seo.test.ts` | **3/3 pass** |
| Backend unit suite (all) | `npm run test:unit` | **99/99 pass** |
| Backend typecheck | `npx tsc --noEmit` | pass |
| Website typecheck + production build | `next build` | pass |
| Website lint | `npm run lint -- --quiet` | pass (0 errors) |
| SEO regression check (built site) | `npm run seo:check -- http://localhost:3100` | **94/94 pass** (first run: 78 pass, 19 fail; all fixed, see below) |
| Heading change preserves the UI | computed-style comparison in headless Chrome, 1366 px and 390 px | **12/12 identical** |
| API attack scan (1,144 routes, 7,242 requests) | `scripts/dast.mts` | 0 critical/medium/low. The 3 "high" findings are deliberate 503 "not ready" answers (migration 065 not run; bill payments off) |
| Admin SEO endpoints without a session | curl | 401 |

## What `seo-check` verifies
- 12 public pages: 200, a title ≤ 70 characters with no doubled brand, a 50–170 character description, a self canonical, indexable, exactly one H1.
- 10 private and utility pages: not indexable.
- 7 crawl traps and unknown addresses: 404.
- 3 filtered views: noindex, canonical to the clean page.
- robots.txt: points to the sitemap, doesn't block noindexed pages, doesn't block the site.
- Sitemap index and children: valid, canonical host only, no duplicates, no private pages.
- Every sampled sitemap URL: 200, indexable, self-canonical.
- Structured data: Organization, WebSite and RealEstateListing; no ratings.

## Bugs found and fixed while testing
1. **Sitemap listed paused listings.** Until migration 067 runs, `seo_exclude` doesn't exist; the fallback query dropped the `availability_paused_at` check too, so 3 paused listings were in the sitemap while their pages said noindex. Fixed, and covered by a regression test.
2. `/for-rent/9-bedroom-apartments` was parsed as a place name. Now 404.
3. 20 public pages had no canonical. Added.
4. Titles on /about, /contact and /waitlist repeated the brand. Fixed.
5. 3 descriptions were over 170 characters. Shortened.
6. Several H1s on /home (5), /about (2) and /faq (2): section headings changed to h2. Verified visually identical (computed styles and box sizes match).

## Known data issue (not code)
Some listing titles in the database contain mis-encoded characters (e.g. "Harmony Court â€“ 2 Bedroom Flats": a dash saved with the wrong encoding). Fix the text in Admin → Listings. It shows in titles and structured data.
