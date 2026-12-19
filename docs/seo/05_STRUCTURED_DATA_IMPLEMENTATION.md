# 5. Structured data

| Page | Types | Source of every value |
|---|---|---|
| All pages (root layout) | `Organization`, `WebSite` | Name and URL. Logo `/apple-touch-icon.png` (180 px). `sameAs` = Control centre socials + Admin → SEO profiles (https only). `contactPoint` only if email or phone is set in the Control centre. |
| Property | `RealEstateListing` (with `about`: Apartment/House/Place, `PostalAddress`, `GeoCoordinates` if set) + `Offer` (NGN, availability, lease/sell) + `BreadcrumbList` | The listing record only. Not output on private-link (`?k=`) views. |
| Landing pages | `BreadcrumbList` | Address segments |
| Guides | `Article` + `BreadcrumbList` | Guide record: author, dates, cover |
| Guides index | `BreadcrumbList` | – |
| Careers job | `JobPosting` | Existing |

## Deliberately not used
- **No `AggregateRating` or `Review` markup.** Reviews exist, but Google's guidelines forbid self-serving review snippets for your own business, and the brief forbids anything that could look like fabricated ratings. The SEO check fails if ratings appear in homepage JSON-LD.
- **No `LocalBusiness` with an address.** No verified public office address is configured (see 06).
- **No `FAQPage`.** Google limits FAQ rich results to authoritative government and health sites.

## Validation
- `scripts/seo-check.mjs` checks Organization, WebSite and RealEstateListing with an NGN offer.
- Before launch, test one property URL in Google's Rich Results Test and the Schema.org validator. This needs internet access from a browser.
