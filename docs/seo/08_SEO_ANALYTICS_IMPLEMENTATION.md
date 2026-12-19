# 8. SEO analytics implementation

| Source | What it measures | Status |
|---|---|---|
| RentCreeb first-party analytics (`web_events`) | Organic-search visits by landing page, Web Vitals (LCP/INP/CLS/FCP/TTFB), 404 hits, conversions | **Live**, after cookie consent |
| Google Search Console API | Impressions, clicks, CTR, position, queries, pages, devices, countries, sitemap status | **Built, not connected.** Needs `GSC_SERVICE_ACCOUNT_JSON` and `GSC_SITE_URL` on Render |
| Google PageSpeed Insights | Lab scores and Chrome field data for one URL | Built. Set `PSI_API_KEY` to avoid the shared quota |
| Google Analytics 4 | Optional, only after analytics consent, IP anonymised, ad signals off | Built. Off until a `G-` ID is set in Admin → SEO |

## Conversion events (first-party; also sent to GA4 when it is loaded)
- `sign_up`
- `enquiry_sent`
- `checkout_started` (inspection, short-let)
- `inspection_booked`
- `shortlet_request_sent` (new)
- `listing_submitted`
- `contact_submit`
- `waitlist_join`
- `not_found`

No personal data is sent in event properties.

## Connect Search Console
1. Verify the domain property `sc-domain:rentcreeb.com` (DNS TXT record), or the URL-prefix property `https://www.rentcreeb.com/` (HTML tag: paste the code in Admin → SEO → Settings).
2. Google Cloud: create a service account and a JSON key, and enable the "Google Search Console API".
3. Search Console → Settings → Users → add the service account email as a **Restricted** user.
4. Render env: `GSC_SERVICE_ACCOUNT_JSON` = the key JSON, and `GSC_SITE_URL` = `sc-domain:rentcreeb.com` (or the URL prefix). Redeploy.
5. Search Console → Sitemaps → submit `https://www.rentcreeb.com/sitemap.xml`.
6. Bing Webmaster Tools: import from Search Console, or paste the `msvalidate.01` code in Admin.
