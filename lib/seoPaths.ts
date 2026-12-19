/**
 * Location and category landing pages under /for-rent, /for-sale and /short-let:
 *
 *   /for-rent                                   everything for rent
 *   /for-rent/lagos                             a state
 *   /for-rent/lagos/lekki-phase-1               an area in a state
 *   /for-rent/apartments[/lagos[/lekki-phase-1]]          a property type, optionally in a place
 *   /for-rent/2-bedroom-apartments[/lagos[/yaba]]         bedrooms + type, optionally in a place
 *
 * Only these shapes exist; anything else is a 404 (no crawl traps). Place names come from live listings, so a place
 * segment is only valid when RentCreeb has (or had) inventory there. No imports: unit-tested directly.
 */

export type ListedIn = "for-rent" | "for-sale" | "short-let";
export type TypeInfo = { value: string; slug: string; label: string; bedrooms: boolean };

/** Property types that get pages. `value` is the backend's property_type. */
export const TYPES: TypeInfo[] = [
  { value: "apartment", slug: "apartments", label: "Apartments", bedrooms: true },
  { value: "flat", slug: "flats", label: "Flats", bedrooms: true },
  { value: "duplex", slug: "duplexes", label: "Duplexes", bedrooms: true },
  { value: "bungalow", slug: "bungalows", label: "Bungalows", bedrooms: true },
  { value: "terrace", slug: "terraced-houses", label: "Terraced houses", bedrooms: true },
  { value: "studio", slug: "studio-apartments", label: "Studio apartments", bedrooms: false },
  { value: "self-contain", slug: "self-contained-apartments", label: "Self-contained apartments", bedrooms: false },
  { value: "land", slug: "land", label: "Land", bedrooms: false },
  { value: "commercial", slug: "commercial-properties", label: "Commercial properties", bedrooms: false },
];
const BY_SLUG = new Map(TYPES.map((t) => [t.slug, t]));
export const typeByValue = (v: string | null | undefined) => TYPES.find((t) => t.value === v) ?? null;

/** Same rules as the backend's services/seo.ts slug(). */
export function slug(s: string | null | undefined) {
  return String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

export type ListingPath = { listedIn: ListedIn; type: TypeInfo | null; beds: number | null; stateSlug: string | null; areaSlug: string | null };

/** Reads the segments after /for-rent etc. Returns null for any shape that doesn't exist (the page then 404s). */
export function parseListingPath(listedIn: ListedIn, segments: string[] = []): ListingPath | null {
  const segs = segments.map((s) => decodeURIComponent(s));
  if (segs.length > 3 || segs.some((s) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s))) return null;
  let type: TypeInfo | null = null; let beds: number | null = null;
  const first = segs[0];
  if (first) {
    const m = first.match(/^([1-6])-bedroom-(.+)$/);
    const t = BY_SLUG.get(m ? m[2] : first);
    if (t && (!m || t.bedrooms)) { type = t; beds = m ? Number(m[1]) : null; segs.shift(); }
    else if (m || /^\d+-bedroom/.test(first)) return null; // "2-bedroom-land", "9-bedroom-…" and unknown types
  }
  if (segs.length > 2) return null;
  return { listedIn, type, beds, stateSlug: segs[0] ?? null, areaSlug: segs[1] ?? null };
}

export function listingPath(p: { listedIn: ListedIn; type?: TypeInfo | null; beds?: number | null; state?: string | null; area?: string | null }) {
  const parts: string[] = [`/${p.listedIn}`];
  if (p.type) parts.push(p.beds ? `${p.beds}-bedroom-${p.type.slug}` : p.type.slug);
  if (p.state) { parts.push(slug(p.state)); if (p.area) parts.push(slug(p.area)); }
  return parts.join("/");
}

const VERB: Record<ListedIn, string> = { "for-rent": "for rent", "for-sale": "for sale", "short-let": "" };

/** "2 bedroom apartments for rent in Lekki Phase 1, Lagos", "Short-let apartments in Lagos", "Land for sale in Nigeria". */
export function listingHeading(p: { listedIn: ListedIn; type?: TypeInfo | null; beds?: number | null; state?: string | null; area?: string | null }) {
  const place = p.area ? `${p.area}, ${p.state}` : p.state ?? "Nigeria";
  let what = p.type ? p.type.label : p.listedIn === "for-sale" ? "Houses, apartments and land" : "Houses and apartments";
  if (p.beds && p.type) what = `${p.beds} bedroom ${p.type.label.toLowerCase()}`;
  if (p.listedIn === "short-let") return `Short-let ${p.type ? what.toLowerCase() : "apartments"} in ${place}`;
  return `${what} ${VERB[p.listedIn]} in ${place}`;
}

/** Query parameters that only sort or page the same set keep the page indexable; any other filter makes a variant. */
export function isFilteredVariant(params: Record<string, string | string[] | undefined>) {
  return Object.entries(params).some(([k, v]) => v !== undefined && v !== "" && !["page", "sortBy", "limit"].includes(k));
}

/** Nigeria's 36 states and the FCT: valid state pages even before RentCreeb has listings there (shown, but noindex). */
export const NIGERIAN_STATES = ["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
  "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"];
