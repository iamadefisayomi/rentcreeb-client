# 11. SEO deployment checklist

## Order
1. **Supabase SQL editor:** run `backend/supabase/migrations/067_seo.sql`. It creates seo_settings, seo_pages, seo_redirects and articles, and adds `properties.seo_exclude`; RLS is on. The site works without it, but guides, overrides and redirects need it.
2. **Deploy the backend** (Render). New: `/api/v1/seo/*`, `/api/v1/admin/seo/*`, the `seo` field in property detail, `bedrooms` and `areaExact` list filters, and the admin SEO page.
3. **Deploy the website** (Vercel). It reads the new backend endpoints and falls back safely if they are missing.
4. Run `npm run seo:check -- https://www.rentcreeb.com` in `website/`. Expect all checks to pass.

## After deploy
- [ ] Vercel → Domains: make `rentcreeb.com` → `www` a **308 Permanent** redirect (currently 307).
- [ ] Verify Search Console and submit `/sitemap.xml` (see 08).
- [ ] Optional: set `GSC_SERVICE_ACCOUNT_JSON`, `GSC_SITE_URL` and `PSI_API_KEY` on Render.
- [ ] Optional: set the GA4 ID in Admin → SEO → Settings.
- [ ] Rich Results Test on one property URL.
- [ ] **Business decision:** the 18 sample listings from `@rentcreeb.test` accounts are visible to visitors (kept out of search). Remove or keep them (`node seed-*.mjs --clean` removes seeded data).
- [ ] Fix the mis-encoded listing titles (see 10).

## Rollback
- Website: redeploy the previous Vercel deployment.
- Backend: redeploy the previous Render deploy.
- The migration only adds tables and one nullable column. To undo it, drop the four tables and the column; no existing data changes.

## CI
`website/.github/workflows/ci.yml` now runs `test:seo` before the build and `seo:check` against the built site after it.
