/**
 * Listing options, the same as the app (app/src/lib/listing.ts and screens/agent/AddListing.tsx), so a property added
 * on the website and in the app looks the same everywhere.
 */
export const RESIDENTIAL_TYPES = [
  "apartment", "mini-flat", "self-contain", "room-and-parlour", "studio", "shared-apartment", "serviced-apartment",
  "duplex", "semi-detached-duplex", "detached-duplex", "terrace", "townhouse", "bungalow", "maisonette", "penthouse", "mansion",
] as const;
export const LISTING_TYPES = [...RESIDENTIAL_TYPES, "commercial", "land"] as const;

export const TYPE_LABEL: Record<string, string> = {
  apartment: "Apartment / Flat", "mini-flat": "Mini Flat (1-bed)", "self-contain": "Self-Contain", "room-and-parlour": "Room & Parlour", studio: "Studio",
  "shared-apartment": "Shared Apartment", "serviced-apartment": "Serviced Apartment", duplex: "Duplex", "semi-detached-duplex": "Semi-Detached Duplex",
  "detached-duplex": "Detached Duplex", terrace: "Terrace", townhouse: "Townhouse", bungalow: "Bungalow", maisonette: "Maisonette", penthouse: "Penthouse",
  mansion: "Mansion", commercial: "Commercial", land: "Land",
};
export const typeLabel = (t?: string | null) => (t ? TYPE_LABEL[t] ?? t.split(/[-_]/).map((w) => (w[0]?.toUpperCase() ?? "") + w.slice(1)).join(" ") : "Property");

export const COMMERCIAL_USES = ["Office space", "Shop", "Warehouse", "Event centre", "Showroom", "Restaurant", "Hotel", "Filling station", "Mixed use"];
export const LAND_TITLES = ["Certificate of Occupancy (C of O)", "Governor's Consent", "Deed of Assignment", "Registered Survey", "Excision / Gazette", "Family receipt"];
export const AMENITIES = ["Furnished", "Pet Friendly", "Swimming Pool", "Balcony", "Water Included", "Electricity", "24/7 power", "Generator", "Air Conditioning", "Gym", "Borehole", "Elevator"];
export const SECURITY = ["Alarm System", "Access Gate", "Electric Fencing", "Security Guard", "CCTV"];
export const NEARBY_CATEGORIES: [string, string][] = [["education", "School"], ["healthcare", "Hospital / clinic"], ["transport", "Transport"], ["markets", "Market / shopping"]];

export const isLand = (t?: string | null) => t === "land";
export const isCommercial = (t?: string | null) => t === "commercial";

export type PricePeriod = "year" | "month" | "outright" | "night";
export const perSuffix = (p?: string | null) => (p === "outright" ? "" : p === "night" ? "/night" : p === "month" ? "/month" : "/year");
export const priceLabel = (p?: string | null) => (p === "outright" ? "Sale price" : p === "night" ? "Price per night" : p === "month" ? "Monthly rent" : "Annual rent");

/** Listing status labels and colours (same meaning as the app's My Listings). */
export const LISTING_STATUS: Record<string, [string, string]> = {
  approved: ["Live", "bg-emerald-50 text-emerald-700"],
  rented: ["Rented", "bg-blue-50 text-primary"],
  pending: ["In review", "bg-amber-50 text-amber-700"],
  unlisted: ["Draft", "bg-slate-100 text-slate-600"],
  paused: ["Paused", "bg-slate-100 text-slate-600"],
  rejected: ["Needs changes", "bg-red-50 text-red-700"],
};

/** Video tour hosts the backend accepts (the backend checks the link again). */
export const VIDEO_HOSTS = /^(https?:\/\/)?([a-z0-9-]+\.)*(youtube\.com|youtu\.be|vimeo\.com|tiktok\.com|instagram\.com|facebook\.com|fb\.watch|loom\.com|dailymotion\.com|dai\.ly|streamable\.com)\//i;
export const MAX_VIDEO_LINKS = 5;

/** For rent / For sale / Short let (land on rent = "Lease"). Same words as the app. */
export type ListingKind = "for-rent" | "for-sale" | "short-let";
export const listingKind = (p: { listed_in?: string | null; price_period?: string | null }): ListingKind =>
  p.price_period === "outright" ? "for-sale" : p.listed_in === "short-let" || p.price_period === "night" ? "short-let" : p.listed_in === "for-sale" ? "for-sale" : "for-rent";
export const KIND_INFO: Record<ListingKind, { label: string; blurb: string; badge: string; ring: string }> = {
  "for-rent": { label: "For rent", blurb: "Yearly or monthly rent. Tenants book inspections.", badge: "bg-blue-600 text-white", ring: "border-blue-600 bg-blue-50" },
  "for-sale": { label: "For sale", blurb: "One asking price. Buyers book inspections and enquire.", badge: "bg-emerald-600 text-white", ring: "border-emerald-600 bg-emerald-50" },
  "short-let": { label: "Short let", blurb: "Furnished, by the night. Guests book and pay online.", badge: "bg-orange-600 text-white", ring: "border-orange-600 bg-orange-50" },
};
export const kindLabel = (p: { listed_in?: string | null; price_period?: string | null; property_type?: string | null }) => {
  const k = listingKind(p); return k === "for-rent" && p.property_type === "land" ? "Lease" : KIND_INFO[k].label;
};
