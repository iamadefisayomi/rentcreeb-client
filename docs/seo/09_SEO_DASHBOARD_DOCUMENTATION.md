# 9. SEO dashboard (Admin → Platform → SEO)

Full admins only: managers are denied by the default-deny rule. Every change is written to the audit log (`seo.*` actions).

| Tab | What it does |
|---|---|
| **Health** | Counts: live listings, listings in search, sample listings, location pages indexed vs possible. Checks, each with a severity: sample listings live, thin descriptions, fewer than 3 photos, missing location, duplicate titles, landing page coverage, guide problems, duplicate override titles, redirect chains, migration status. "Page not found" addresses from analytics, each with a one-click "Redirect…". |
| **Search data** | Search Console totals, queries, pages and sitemaps (or setup steps when it isn't connected). First-party organic visits by landing page. A PageSpeed test for any rentcreeb.com URL. Each panel names its source and date range. |
| **Guides** | List, create, edit, AI suggestions, mark checked, publish, schedule, unpublish, archive. |
| **Page overrides** | Per-path title, description, share image, intro and "hide from search". |
| **Redirects** | 301/302/410 internal redirects, with on/off and delete. |
| **Settings** | Index threshold, Search Console and Bing verification, GA4 ID, official profile links, extra robots blocks, homepage title and description. |

There is also a per-listing exclusion: `PATCH /admin/seo/listings/:id { exclude }` sets `properties.seo_exclude`.

**Data honesty:** when a source is not connected, the dashboard says so and shows nothing. It never estimates or fills in figures.
