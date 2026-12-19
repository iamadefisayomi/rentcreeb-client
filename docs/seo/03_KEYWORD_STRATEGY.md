# 3. Keyword strategy (hypotheses until measured)

**No search volumes are given.** Without Search Console or a keyword tool we have none, and inventing them would mislead. Treat every row as a hypothesis. Connect Search Console, wait 4–8 weeks, then keep what earns impressions.

## Intent clusters and the page that serves each
| Cluster | Example searches (hypothesis) | Page | Status |
|---|---|---|---|
| Rent by place | "flats for rent in Yaba", "houses for rent in Lekki" | `/for-rent/{state}/{area}` | Built; indexed once ≥3 live listings |
| Rent by type and size | "2 bedroom apartment for rent in Lagos" | `/for-rent/2-bedroom-apartments/lagos` | Built; same threshold |
| Short-let | "short let apartments in Lekki", "shortlet Abuja" | `/short-let/{state}/{area}`, `/stays` | Built |
| Buy | "land for sale in Ibeju-Lekki", "duplex for sale Lagos" | `/for-sale/...` | Built; no live sale listings yet |
| Safety (informational) | "how to avoid rent scams in Lagos", "what to check at a house inspection" | `/guides/...` | Platform built; content to be written |
| Costs (informational) | "agency and legal fees for renting in Lagos" | Guide | To write, with sourced facts |
| Products | "rent savings app Nigeria", "co-tenancy Lagos", "find an artisan Lagos" | `/rentkeepa`, `/co-tenancy`, `/artisans` | Existing pages, now with canonicals |
| Brand | "RentCreeb" | `/` | Organization + WebSite structured data |

## Rules
- One page per intent. No near-duplicate pages for spelling variants such as "shortlet" and "short let".
- Headings say exactly what the page lists, built from real data (`listingHeading`).
- No keyword lists in meta tags (the `keywords` meta was removed). No stuffing in intros.
- New landing pages only appear when real listings exist; the threshold is set in Admin → SEO → Settings.
