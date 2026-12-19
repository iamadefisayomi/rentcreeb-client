#!/usr/bin/env node
/**
 * SEO regression check against a running site (read-only GET requests).
 *   node scripts/seo-check.mjs https://www.rentcreeb.com      (after a deploy)
 *   node scripts/seo-check.mjs http://localhost:3000           (before one)
 * Fails (exit 1) when an indexability rule breaks: private pages indexable, crawl traps answering 200,
 * missing canonicals or titles, a broken sitemap or robots.txt.
 */
const BASE = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const SITE = "https://www.rentcreeb.com";
let failed = 0; let passed = 0;
const ok = (cond, msg) => { if (cond) { passed++; console.log("  ✔", msg); } else { failed++; console.log("  ✖", msg); } };

async function get(path) {
  const res = await fetch(BASE + path, { redirect: "manual", headers: { "User-Agent": "RentCreeb-SEO-check" } });
  const text = res.status === 200 ? await res.text() : "";
  const pick = (re) => (text.match(re) || [])[1] ?? null;
  return {
    status: res.status, text, location: res.headers.get("location"), xRobots: res.headers.get("x-robots-tag"),
    title: pick(/<title>([^<]*)<\/title>/), canonical: pick(/<link rel="canonical" href="([^"]+)"/), robots: pick(/<meta name="robots" content="([^"]+)"/),
    h1s: (text.match(/<h1[\s>]/g) || []).length, description: pick(/<meta name="description" content="([^"]*)"/),
  };
}
const indexable = (p) => !/noindex/.test(p.robots || "") && !/noindex/.test(p.xRobots || "");

console.log(`SEO check: ${BASE}\n`);

console.log("Public pages: 200, one H1, title, description, self canonical, indexable");
for (const path of ["/", "/for-rent", "/for-sale", "/short-let", "/artisans", "/rentkeepa", "/co-tenancy", "/about", "/contact", "/faq", "/careers", "/home"]) {
  const p = await get(path);
  if (p.status !== 200) { ok(false, `${path} answered ${p.status}`); continue; }
  ok(!!p.title && p.title.length <= 70 && !/RentCreeb.*\|.*RentCreeb/.test(p.title), `${path} title "${p.title}"`);
  ok(!!p.description && p.description.length >= 50 && p.description.length <= 170, `${path} description (${p.description?.length ?? 0} chars)`);
  ok(p.canonical === SITE + (path === "/" ? "" : path), `${path} canonical ${p.canonical}`);
  ok(indexable(p), `${path} indexable`);
  ok(p.h1s === 1, `${path} has one H1 (${p.h1s})`);
}

console.log("\nPrivate and utility pages: noindex");
for (const path of ["/signin", "/signup", "/reset/password", "/compare", "/payment/complete", "/verification/complete", "/maintenance", "/coming-soon"]) {
  const p = await get(path);
  ok(p.status !== 200 || !indexable(p), `${path} not indexable (${p.status}${p.robots ? ", " + p.robots : ""})`);
}
for (const path of ["/dashboard", "/messages"]) {
  const p = await get(path);
  ok(p.status !== 200 || !indexable(p), `${path} not indexable when signed out (${p.status})`);
}

console.log("\nCrawl traps and unknown addresses: 404");
for (const path of ["/for-rent/garbage/path/x", "/for-rent/9-bedroom-apartments", "/for-sale/a/b/c/d", "/short-let/2-bedroom-land", "/guides/does-not-exist", "/sitemaps/nope.xml", "/property/00000000-0000-0000-0000-000000000000"]) {
  const p = await get(path);
  ok(p.status === 404 || p.status === 410, `${path} → ${p.status}`);
}

console.log("\nFiltered listing views: noindex, canonical to the clean page");
for (const [path, canon] of [["/for-rent?min=500000", "/for-rent"], ["/for-rent?bedrooms=2&max=9000000", "/for-rent"], ["/short-let?guests=4", "/short-let"]]) {
  const p = await get(path);
  ok(p.status === 200 && !indexable(p) && p.canonical === SITE + canon, `${path} noindex → ${p.canonical}`);
}

console.log("\nrobots.txt and sitemaps");
const robots = await get("/robots.txt");
ok(robots.status === 200 && robots.text.includes(`Sitemap: ${SITE}/sitemap.xml`), "robots.txt points at the sitemap");
ok(!/Disallow: \/(signin|signup|reset)\b/.test(robots.text), "robots.txt does not block noindexed pages (Google must see the tag)");
ok(!/^Disallow: \/\s*$/m.test(robots.text), "robots.txt does not block the whole site");
const index = await get("/sitemap.xml");
ok(index.status === 200 && index.text.includes("<sitemapindex"), "sitemap.xml is a sitemap index");
const children = [...index.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
ok(children.length > 0, `${children.length} child sitemaps`);
const urls = [];
for (const c of children) {
  const s = await get(c.replace(SITE, ""));
  ok(s.status === 200 && s.text.includes("<urlset"), `${c.replace(SITE, "")} is valid`);
  urls.push(...[...s.text.matchAll(/<url><loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&")));
}
ok(urls.every((u) => u === SITE || u.startsWith(SITE + "/")), "every sitemap URL is on the canonical host");
ok(new Set(urls).size === urls.length, `no duplicate URLs (${urls.length})`);
ok(!urls.some((u) => /\/(dashboard|signin|signup|compare|mobile-app|messages|api)\b/.test(u)), "no private or non-canonical pages listed");

console.log("\nSample of sitemap URLs: 200, indexable, self-canonical");
const sample = urls.filter((u) => /\/property\/|\/for-(rent|sale)\/|\/short-let\/|\/guides\//.test(u)).slice(0, 12);
for (const u of sample) {
  const p = await get(u.replace(SITE, ""));
  ok(p.status === 200 && indexable(p) && p.canonical === u, `${u.replace(SITE, "")} (${p.status}${indexable(p) ? "" : ", noindex"}${p.canonical === u ? "" : ", canonical " + p.canonical})`);
}

console.log("\nStructured data");
const home = await get("/");
ok(/"@type":"Organization"/.test(home.text) && /"@type":"WebSite"/.test(home.text), "homepage has Organization + WebSite");
ok(!/"aggregateRating"|"reviewCount"/.test(home.text.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g)?.join("") ?? ""), "no ratings claimed in homepage structured data");
const prop = sample.find((u) => u.includes("/property/"));
if (prop) {
  const p = await get(prop.replace(SITE, ""));
  ok(/"@type":"RealEstateListing"/.test(p.text) && /"priceCurrency":"NGN"/.test(p.text), "listing page has RealEstateListing with an NGN offer");
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
