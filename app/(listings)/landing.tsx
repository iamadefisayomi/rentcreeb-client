import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { NIGERIAN_STATES, isFilteredVariant, listingHeading, listingPath, parseListingPath, slug, typeByValue, TYPES, type ListedIn } from "@/lib/seoPaths";
import { abs, buildMetadata, getInventory, getSeoConfig, naira, pageOverride, SITE, type Facet } from "@/lib/seo";
import JsonLd, { breadcrumbs } from "@/components/JsonLd";

const SECTION: Record<ListedIn, string> = { "for-rent": "For rent", "for-sale": "For sale", "short-let": "Short lets" };

/**
 * Resolves a listing address (/for-rent/2-bedroom-apartments/lagos/yaba …) into its filters, heading, real inventory
 * figures and indexability. Unknown shapes and places are 404s. Shared by the layout and the page (cached per request).
 */
export const resolveLanding = cache(async (listedIn: ListedIn, segments: string[] = []) => {
  const p = parseListingPath(listedIn, segments);
  if (!p) notFound();
  const [{ facets, ok }, { settings }] = await Promise.all([getInventory(), getSeoConfig()]);
  // Place names as written on the listings ("Ikeja GRA"), found from their slugs.
  const state = p.stateSlug ? facets.find((f) => f.state && slug(f.state) === p.stateSlug)?.state ?? NIGERIAN_STATES.find((s) => slug(s) === p.stateSlug) ?? null : null;
  if (p.stateSlug && !state && ok) notFound();
  const area = p.areaSlug ? facets.find((f) => f.area && f.state === state && slug(f.area) === p.areaSlug)?.area ?? null : null;
  if (p.areaSlug && !area && ok) notFound();
  const facet: Facet | null = facets.find((f) => f.listedIn === listedIn && f.type === (p.type?.value ?? null) && f.beds === p.beds && f.state === state && f.area === area) ?? null;
  const path = listingPath({ listedIn, type: p.type, beds: p.beds, state, area });
  const heading = listingHeading({ listedIn, type: p.type, beds: p.beds, state, area });
  const count = facet?.count ?? 0;
  // A landing page is indexed only with enough genuine listings; the section roots are always indexable.
  const indexable = ok && (!segments.length || count >= settings.indexThreshold);
  const crumbs = [{ name: "Home", path: "/" }, { name: SECTION[listedIn], path: `/${listedIn}` }];
  if (p.type) crumbs.push({ name: p.type.label, path: listingPath({ listedIn, type: p.type }) });
  if (p.beds && p.type) crumbs.push({ name: `${p.beds} bedroom`, path: listingPath({ listedIn, type: p.type, beds: p.beds }) });
  if (state) crumbs.push({ name: state, path: listingPath({ listedIn, type: p.type, beds: p.beds, state }) });
  if (area) crumbs.push({ name: area, path });
  return { ...p, state, area, path, heading, facet, count, indexable, crumbs, filters: {
    ...(p.type ? { type: p.type.value } : {}), ...(p.beds ? { bedroomsExact: p.beds } : {}), ...(state ? { state } : {}), ...(area ? { areaExact: area } : {}),
  } };
});
export type Landing = Awaited<ReturnType<typeof resolveLanding>>;

const PERIOD: Record<ListedIn, string> = { "for-rent": " a year", "for-sale": "", "short-let": " a night" };

/** A factual one-line summary from live listings (count and real prices), or the intro written in Admin → SEO. */
export async function landingIntro(l: Landing) {
  const o = await pageOverride(l.path);
  if (o?.intro) return o.intro;
  if (!l.facet || !l.count) return null;
  const f = l.facet;
  const price = f.minKobo ? (f.minKobo === f.maxKobo ? ` at ${naira(f.minKobo)}${PERIOD[l.listedIn]}` : `, from ${naira(f.minKobo)} to ${naira(f.maxKobo)}${PERIOD[l.listedIn]} (typical ${naira(f.medianKobo)})`) : "";
  return `${l.count.toLocaleString("en-NG")} verified ${l.count === 1 ? "listing" : "listings"} on RentCreeb${price}. Book an inspection in the app: your fee is protected until the visit happens.`;
}

export async function landingMetadata(l: Landing, searchParams: Record<string, string | string[] | undefined>): Promise<Metadata> {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const intro = await landingIntro(l);
  const description = intro ?? `Browse ${l.heading.charAt(0).toLowerCase()}${l.heading.slice(1)} on RentCreeb: verified listings with photos, prices and inspections you can book safely.`;
  const m = await buildMetadata({ path: page > 1 ? `${l.path}?page=${page}` : l.path, title: page > 1 ? `${l.heading} (page ${page})` : l.heading, description,
    // Filtered and sorted variants of the same list point at the clean address and stay out of the index.
    noindex: !l.indexable || isFilteredVariant(searchParams) });
  if (isFilteredVariant(searchParams)) m.alternates = { canonical: l.path };
  return m;
}

/** Internal links: wider and narrower pages that have real listings, plus breadcrumbs as structured data. */
export async function LandingLinks({ l }: { l: Landing }) {
  const { facets } = await getInventory();
  const { settings } = await getSeoConfig();
  const live = (f: Facet) => f.listedIn === l.listedIn && f.count >= settings.indexThreshold;
  const links = new Map<string, string>();
  const add = (f: Facet) => {
    const type = typeByValue(f.type);
    links.set(listingPath({ listedIn: l.listedIn, type, beds: f.beds, state: f.state, area: f.area }), `${listingHeading({ listedIn: l.listedIn, type, beds: f.beds, state: f.state, area: f.area })} (${f.count})`);
  };
  // Areas in this state, types in this place, and the same type elsewhere.
  for (const f of facets.filter(live)) {
    if (links.size >= 18) break;
    const sameType = f.type === (l.type?.value ?? null) && f.beds === l.beds;
    if (sameType && l.state && f.state === l.state && f.area && f.area !== l.area) add(f);
    else if (!f.beds && f.state === l.state && f.area === l.area && f.type && f.type !== l.type?.value && TYPES.some((t) => t.value === f.type)) add(f);
    else if (sameType && !l.state && f.state && !f.area) add(f);
  }
  links.delete(l.path);
  return (
    <>
      <JsonLd data={breadcrumbs(l.crumbs, SITE)} />
      {links.size ? (
        <nav aria-label="Related searches" className="flex flex-col gap-2 rounded-3xl border bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Related searches</h2>
          <ul className="flex flex-wrap gap-2">
            {[...links].map(([href, text]) => (
              <li key={href}><Link href={href} className="inline-block rounded-full border px-3 py-1 text-[11px] text-slate-700 hover:border-primary hover:text-primary">{text}</Link></li>
            ))}
          </ul>
        </nav>
      ) : null}
    </>
  );
}

export const canonicalUrl = (l: Landing) => abs(l.path);
