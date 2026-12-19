# 4. Programmatic SEO architecture

## Address grammar (`lib/seoPaths.ts`)
```
/{for-rent|for-sale|short-let}[/{N-bedroom-}{type}][/{state}[/{area}]]
```
- Types: apartments, flats, duplexes, bungalows, terraced-houses, studio-apartments, self-contained-apartments, land, commercial-properties.
- A bedroom count of 1–6 is allowed only for the first five types.
- At most 3 segments. Anything else returns **404**. This removed the crawl trap.
- A state must be one of the 36 states + FCT or appear in the inventory. An area must appear in the inventory.

## Data
The backend `GET /api/v1/seo/inventory` (cached 5–10 minutes) returns:
- indexable listings
- `facets`: one pass over real rows giving count, min/median/max price and lastmod for every combination of listing type, property type, bedrooms, state and area

## Page lifecycle
| Live listings for the combination | Result |
|---|---|
| ≥ threshold (default 3) | 200, indexable, in `locations.xml` |
| 1 to threshold−1 | 200 for visitors, `noindex, follow`, not in the sitemap |
| 0, place known | 200, noindex, "no listings" state plus related links |
| Unknown place or shape | 404 |
| Removed for good (admin) | 410 through Admin → SEO → Redirects |

## Uniqueness
Each page's text comes from its own data:
- heading
- count
- real price range (`landingIntro`)
- breadcrumbs
- related searches (up to 18 links to sibling pages with listings)

Staff can add a real local intro per page (Admin → SEO → Page overrides). No text is generated from templates beyond these facts.

## Current state (measured)
There is 1 indexable listing, so **0 of 8** possible landing pages are indexed. This is intended: thin pages stay out until inventory grows.
