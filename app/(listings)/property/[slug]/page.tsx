import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import PropertyDetails from "./PropertyDetails";
import type { PropertyReview } from "./PropertyReviews";
import { getPropertyById } from "@/actions/properties";
import { getReviews } from "@/actions/reviews";
import { getListingTrust } from "@/actions/trust";
import { getMoveInCost } from "@/actions/tenant";
import { idFromPropertySegment, propertyPath } from "@/lib/listingUrl";
import { abs, buildMetadata, SITE } from "@/lib/seo";
import { listingPath, type ListedIn } from "@/lib/seoPaths";
import JsonLd, { breadcrumbs } from "@/components/JsonLd";

export const maxDuration = 60;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
/** Private-link listings open with their token (?k=…) from the owner's shared link. */
const tokenOf = (sp: Record<string, string | string[] | undefined>) => (typeof sp.k === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(sp.k) ? sp.k : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One backend request per page view, shared by the metadata and the page. */
const loadProperty = cache(async (slug: string, k = "") => {
  const res = await getPropertyById(slug, k);
  if (res?.success && res.data) return res.data as any;
  // Only a listing that really doesn't exist is a 404; a slow or waking backend shows the retry screen instead.
  if ((res as any)?.notFound) notFound();
  throw new Error((res as any)?.message || "Could not load this property");
});

/** /property/<words>-<id> loads by the id; older addresses (a bare id or a stored slug) still load, then redirect. */
const keyOf = (segment: string) => idFromPropertySegment(segment) ?? segment;

const VERB: Record<string, string> = { "for-rent": "for Rent", "for-sale": "for Sale", "short-let": "Short Let" };
const words = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** "2 Bedroom Apartment for Rent in Lekki Phase 1, Lagos": built only from fields on the listing. */
function listingTitle(p: any) {
  const where = [p.city, p.state].filter(Boolean).map((x: string) => words(String(x))).join(", ");
  const type = p.type ? words(String(p.type)) : "";
  if (!type) return `${p.title}${where ? ` in ${where}` : ""}`;
  const beds = Number(p.bedrooms) > 0 && !/land|commercial|office/i.test(type) ? `${p.bedrooms} Bedroom ` : "";
  return p.listedIn === "short-let" ? `${beds}${type} Short Let in ${where || "Nigeria"}` : `${beds}${type} ${VERB[p.listedIn] ?? "for Rent"}${where ? ` in ${where}` : ""}`;
}
const PER: Record<string, string> = { yearly: " a year", monthly: " a month", quarterly: " a quarter", daily: " a night", nightly: " a night" };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const k = tokenOf(await searchParams);
  const p = await loadProperty(keyOf(slug), k);
  const title = listingTitle(p);
  const price = Number(p.price) > 0 ? ` ₦${Number(p.price).toLocaleString("en-NG")}${PER[String(p.paymentFrequency ?? "").toLowerCase()] ?? ""}.` : "";
  const lead = `${title}.${price} View photos, details and the full cost, and book an inspection on RentCreeb.`;
  const about = String(p.description ?? "").replace(/\s+/g, " ").trim();
  const m = await buildMetadata({
    path: propertyPath(p), title, absoluteTitle: false,
    description: about ? `${lead} ${about}`.slice(0, 160).replace(/\s\S*$/, "…") : lead,
    image: p.images?.[0] ?? null, imageAlt: p.title,
    // Out of search: private-link listings, and anything the backend says isn't genuinely available (let, paused, sample).
    noindex: !!k || p.seo?.indexable === false,
  });
  if (k) m.robots = { index: false, follow: false };
  return m;
}

/** Schema.org RealEstateListing for what the page shows: the home, its address, photos and asking price. */
function listingJsonLd(p: any) {
  const url = abs(propertyPath(p));
  const type = String(p.type ?? "").toLowerCase();
  const home = /apartment|flat|studio|self/.test(type) ? "Apartment" : /duplex|bungalow|terrace|house/.test(type) ? "House" : /land|commercial|office/.test(type) ? "Place" : "Accommodation";
  const coords = p.location?.coordinates as [number, number] | undefined;
  const freq = String(p.paymentFrequency ?? "").toLowerCase();
  return {
    "@context": "https://schema.org", "@type": "RealEstateListing", "@id": `${url}#listing`, url, name: p.title,
    description: String(p.description ?? "").slice(0, 1000) || undefined,
    image: (p.images ?? []).slice(0, 8),
    datePosted: p.createdAt || undefined,
    about: {
      "@type": home, name: p.title,
      ...(home !== "Place" && Number(p.bedrooms) > 0 ? { numberOfBedrooms: Number(p.bedrooms) } : {}),
      ...(home !== "Place" && Number(p.bathrooms) > 0 ? { numberOfBathroomsTotal: Number(p.bathrooms) } : {}),
      ...(Number(p.floorArea) > 0 ? { floorSize: { "@type": "QuantitativeValue", value: Number(p.floorArea), unitCode: "MTK" } } : {}),
      address: { "@type": "PostalAddress", streetAddress: p.address || undefined, addressLocality: p.city || undefined, addressRegion: p.state || undefined, postalCode: p.zip || undefined, addressCountry: "NG" },
      ...(coords ? { geo: { "@type": "GeoCoordinates", latitude: coords[1], longitude: coords[0] } } : {}),
    },
    ...(Number(p.price) > 0 ? { offers: {
      "@type": "Offer", price: Number(p.price), priceCurrency: "NGN", url,
      availability: p.backendStatus === "rented" ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      businessFunction: p.listedIn === "for-sale" ? "http://purl.org/goodrelations/v1#Sell" : "http://purl.org/goodrelations/v1#LeaseOut",
      ...(freq && PER[freq] ? { priceSpecification: { "@type": "UnitPriceSpecification", price: Number(p.price), priceCurrency: "NGN", unitText: freq === "daily" || freq === "nightly" ? "night" : freq.replace(/ly$/, "") } } : {}),
    } } : {}),
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const k = tokenOf(await searchParams);
  // Listing addresses are usually the listing id: then the reviews load at the same time as the listing.
  const key = keyOf(slug);
  const early = UUID.test(key) ? getReviews(key) : null;
  const property = await loadProperty(key, k);
  // Send every other form of the address (bare id, old slug, renamed title) to the current one, keeping the private-link key.
  const canonical = propertyPath(property);
  if (`/property/${slug}`.toLowerCase() !== canonical.toLowerCase()) permanentRedirect(k ? `${canonical}?k=${encodeURIComponent(k)}` : canonical);
  const reviews = ((await (early ?? getReviews(property._id))).data ?? []) as PropertyReview[];
  const [trust, moveIn] = await Promise.all([getListingTrust(property._id), property.listedIn === "for-rent" ? getMoveInCost(property._id) : null]);
  const where = { listedIn: property.listedIn as ListedIn, state: property.state || null, area: property.city || null };
  const crumbs = [{ name: "Home", path: "/" }, { name: property.listedIn === "for-sale" ? "For sale" : property.listedIn === "short-let" ? "Short lets" : "For rent", path: `/${where.listedIn}` },
    ...(where.state ? [{ name: words(String(where.state)), path: listingPath({ listedIn: where.listedIn, state: where.state }) }] : []), { name: property.title, path: canonical }];
  return (
    <>
      {!k ? <JsonLd data={[listingJsonLd(property), breadcrumbs(crumbs, SITE)]} /> : null}
      <PropertyDetails property={property} reviews={reviews} trust={trust} moveIn={moveIn} />
    </>
  );
}
