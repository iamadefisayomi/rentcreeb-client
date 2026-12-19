# 12. Ongoing SEO maintenance

| How often | Task | Where |
|---|---|---|
| Weekly | Health tab: fix critical and warning checks; redirect genuine 404s | Admin → SEO → Health |
| Weekly | Search Console: coverage errors, new queries, pages losing clicks | Admin → SEO → Search data |
| Monthly | PageSpeed test of home, /for-rent and one property; watch real-user LCP (now about 3.1 s, target ≤ 2.5 s) | Admin → SEO → Search data; Website analytics → Performance |
| Monthly | Publish 2–4 reviewed guides; update outdated ones | Admin → SEO → Guides |
| On each listing approval | Real description, ≥ 3 photos, correct area and state (these drive landing pages) | Admin → Listings |
| Quarterly | Review the index threshold as inventory grows; add real intros to the busiest location pages | Settings, Page overrides |
| Each deploy | CI `seo:check`; after the deploy, run it against production | `npm run seo:check -- https://www.rentcreeb.com` |
| Yearly | Re-audit with this folder as the template | – |

## Performance work recommended (not done: it needs UI decisions)
LCP is about 3.1 s at p75. Likely causes are the large hero media on `/` and listing photos above the fold. Options for approval:
- smaller or poster-first hero video
- `priority` on the first listing image
- fewer client components above the fold

None were changed, because they can alter how the pages look.

## Do not
- Buy links.
- Mass-generate pages.
- Mark up reviews about RentCreeb itself.
- Index filtered URLs.
- Put real-looking demo listings in search.
- Promise rankings.
