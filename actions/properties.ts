"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { errorMessage } from "@/constants";
import { SearchPropertySchemaType } from "@/sections/SearchForms/formSchemas";
import { _properties } from "@/_data/images";
import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";
import { fromWebProperty, toWebProperty } from "@/lib/adapters";
import { uploadImages } from "@/lib/uploads";
import type { NewPropertySchemaType } from "@/sections/dashboard/formSchemas";
import { propertyPath } from "@/lib/listingUrl";

const isNewImage = (img: unknown): img is string | File => (typeof img === "string" && img.startsWith("data:")) || (typeof File !== "undefined" && img instanceof File);
const isUrl = (img: unknown): img is string => typeof img === "string" && /^https?:\/\//.test(img);

/**
 * Listings now live in the RentCreeb backend (Supabase + Bunny), shared with the app. Functions keep their old
 * names, arguments and return shapes; results are converted to the old document shape by lib/adapters.
 */


/** Friendly versions of the backend's listing rules. */
function listingError(e: unknown) {
  if (e instanceof ApiError) {
    if (e.code === "VERIFICATION_REQUIRED") return "Verify your identity (NIN) before publishing a listing. Go to Account → Verification.";
    if (e.code === "SUBSCRIPTION_REQUIRED") return "An active RentCreeb plan is required to publish listings. Choose a plan under My Plan.";
    if (e.code === "PHONE_VERIFICATION_REQUIRED") return "Confirm your email address (or phone number) before uploading photos.";
    if (e.status === 403 && /role/i.test(e.message)) return "Only agent and landlord accounts can list properties.";
  }
  return e instanceof Error ? e.message : "Something went wrong";
}

// ------------------------- UPDATE PROPERTY -------------------------
export async function updateProperty(propertyId: string, payload: Partial<NewPropertySchemaType>) {
  try {
    if (!propertyId || typeof propertyId !== "string") throw new Error("Invalid property ID");
    const { property } = await api(`/properties/${encodeURIComponent(propertyId)}`, { auth: "required" });
    const id = property.id as string;
    const body = fromWebProperty({ ...toWebProperty(property), ...payload } as any);
    delete body.media;
    delete body.publish;
    await api(`/properties/${id}`, { method: "PATCH", body, auth: "required" });

    // Photos: remove the ones taken out of the form, upload the new ones (appended after the kept ones).
    if (Array.isArray(payload.images)) {
      const keep = new Set(payload.images.filter(isUrl));
      const media = (property.property_media ?? []) as { id: string; url: string; media_type: string }[];
      for (const m of media) if (m.media_type === "image" && !keep.has(m.url)) await api(`/properties/${id}/media/${m.id}`, { method: "DELETE", auth: "required" });
      const fresh = payload.images.filter(isNewImage);
      if (fresh.length) {
        const urls = await uploadImages(fresh, "properties");
        await api(`/properties/${id}/media`, { body: { media: urls.map((url) => ({ url, type: "image" })) }, auth: "required" });
      }
    }
    revalidatePath(Routes.dashboard["professional tools"]["my properties"]);
    return { success: true, message: "Property updated successfully" };
  } catch (err) {
    return errorMessage(listingError(err));
  }
}

// ------------------------- CREATE NEW PROPERTY -------------------------
export async function createNewProperty(payload: NewPropertySchemaType) {
  try {
    if (!payload?.title || !payload.listedIn || !payload.type) throw new Error("Missing required property fields.");
    const images = (payload.images ?? []) as (string | File)[];
    const uploaded = images.filter(isNewImage).length ? await uploadImages(images.filter(isNewImage), "properties") : [];
    const urls = [...images.filter(isUrl), ...uploaded];
    if (!urls.length) throw new Error("Image upload failed. No valid images returned.");
    const { property, message } = await api("/properties", { body: fromWebProperty(payload as any, urls), auth: "required" });
    revalidatePath("/");
    return {
      success: true,
      message: message === "Submitted for approval" ? "Property submitted. It goes live once RentCreeb approves it." : "Property created successfully.",
      data: { id: property.id, slug: property.slug ?? property.id },
    };
  } catch (err) {
    return errorMessage(listingError(err) || "Failed to create property.");
  }
}

// ------------------------- STATUS -------------------------
/**
 * Change only a listing's status (from My Properties), without re-sending its details or photos.
 */
export async function updatePropertyStatus(propertyId: string, status: string) {
  try {
    if (!propertyId || typeof propertyId !== "string" || !status) throw new Error("Invalid status update");
    const { property } = await api(`/properties/${encodeURIComponent(propertyId)}`, { auth: "required" });
    const body = fromWebProperty({ ...toWebProperty(property), status } as any);
    delete body.media;
    delete body.publish;
    await api(`/properties/${property.id}`, { method: "PATCH", body, auth: "required" });
    revalidatePath(Routes.dashboard["professional tools"]["my properties"]);
    return { success: true, message: "Status updated successfully" };
  } catch (err) {
    return errorMessage(listingError(err));
  }
}

// ------------------------- READ -------------------------
export type NearbyCategory = "education" | "healthcare" | "transport" | "markets" | "religious" | "security" | "utilities";
export type NearbyPlace = { id: string; name: string; category: NearbyCategory; distanceKm: number | null; rating: number | null };

export async function getPropertyById(propertyId: string, k = "") {
  try {
    const { property, agent, reviewsSummary, similar, seo } = await publicApi(`/properties/${encodeURIComponent(propertyId)}`, k ? { query: { k } } : {});
    const data = {
      ...toWebProperty({ ...property, rating: reviewsSummary?.average, reviewCount: reviewsSummary?.count }, agent)!,
      // Places near the listing (schools, hospitals, transport…), nearest first.
      nearby: ((property.nearby_places ?? []) as any[])
        .map((n) => ({ id: n.id as string, name: n.name as string, category: n.category as NearbyCategory, distanceKm: n.distance_km == null ? null : Number(n.distance_km), rating: n.rating == null ? null : Number(n.rating) }))
        .sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9)),
      similar: mapList(similar ?? []).slice(0, 4).map(toCard),
      // Whether search engines may index this page (the backend decides: sold/let, paused, sample or excluded listings may not).
      seo: (seo ?? { indexable: true, reason: null }) as { indexable: boolean; reason: string | null },
    };
    return { success: true, data };
  } catch (err: any) {
    if (err instanceof ApiError && err.status === 404) return { success: false, data: null, notFound: true, message: "Property not found" };
    return errorMessage(err.message);
  }
}

/** Public listing searches are the same for everyone, so they are cached briefly (seconds). */
const LIST_TTL = 60;

const mapList = (list: any[] = []) => list.map((p) => toWebProperty(p, p.owner)).filter(Boolean) as any[];

/**
 * Just what a property card shows (sections/property/propertyLayout.tsx). Listing grids send this instead of the
 * full listing (about 60 fields with the whole description), which cut the /for-rent page to a fraction of its size.
 */
const toCard = (p: any) => ({
  _id: p._id, slug: p.slug, title: p.title, images: (p.images ?? []).slice(0, 6), listedIn: p.listedIn, views: p.views, isVerified: p.isVerified, sponsored: !!p.sponsored, promotion: p.promotion ?? null,
  paymentFrequency: p.paymentFrequency, price: p.price, bedrooms: p.bedrooms, bathrooms: p.bathrooms, floorArea: p.floorArea, landArea: p.landArea,
  address: p.address, city: p.city, state: p.state, type: p.type, furnished: p.furnished, averageRating: p.averageRating, reviewCount: p.reviewCount,
  inspectionFee: p.inspectionFee, isAvailable: p.isAvailable, backendStatus: p.backendStatus, createdAt: p.createdAt,
  description: p.description && p.description.length > 220 ? `${p.description.slice(0, 217).trimEnd()}…` : p.description,
});

export async function getPropertyByUserId(userId: string) {
  try {
    const { properties } = await api("/properties", { query: { owner: userId, limit: 50, withOwner: true }, revalidate: LIST_TTL });
    return { success: true, data: mapList(properties) };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

export async function getCurrentUserProperties() {
  try {
    const { properties } = await api("/properties/mine", { auth: "required" });
    return { success: true, data: mapList(properties) };
  } catch (err: any) {
    if (err instanceof ApiError && err.status === 403) return { success: true, data: [] };
    return errorMessage(err.message);
  }
}

export async function deleteProperty(propertyId: string) {
  try {
    if (!propertyId || typeof propertyId !== "string") throw new Error("Invalid property ID");
    await api(`/properties/${encodeURIComponent(propertyId)}`, { method: "DELETE", auth: "required" });
    return { success: true, message: "Property deleted successfully" };
  } catch (err: any) {
    return errorMessage(err.message);
  } finally {
    revalidatePath(Routes.dashboard["professional tools"]["my properties"]);
  }
}

// ------------------------- SEARCH -------------------------
const SORT: Record<string, string> = { newest: "newest", oldest: "oldest", priceLow: "price_asc", priceHigh: "price_desc" };
const TYPE: Record<string, string> = { apartment: "apartment", duplex: "duplex", bungalow: "bungalow", studio: "studio", terrace: "terrace", townhouse: "terrace", "self contain": "self-contain", "self-contain": "self-contain", land: "land", commercial: "commercial" };
const LISTED: Record<string, string> = { "for-rent": "for-rent", rent: "for-rent", "for-sale": "for-sale", sale: "for-sale", buy: "for-sale", "short-let": "short-let", "short let": "short-let" };
const clean = (v: unknown) => (v && v !== "all" ? String(v) : undefined);

/** ~5 km box around a [lng, lat] point (the old search used $near within 5 km). */
function boxAround(coords?: (number | undefined | null)[] | null, km = 5) {
  if (!coords || coords.length !== 2 || coords.some((c) => typeof c !== "number")) return {};
  const [lng, lat] = coords as number[];
  const dLat = km / 111;
  const dLng = km / (111 * Math.cos((lat * Math.PI) / 180) || 1);
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}

function searchQuery(filters: Partial<SearchPropertySchemaType & { sortBy: string }>, limit: number, page: number) {
  const type = clean(filters.type)?.toLowerCase();
  return {
    page, limit,
    // The listing pages pass "listenIn" (sic); accept both spellings.
    listedIn: LISTED[String(clean(filters.listedIn ?? (filters as any).listenIn) ?? "").toLowerCase()],
    type: type ? TYPE[type] ?? type : undefined,
    state: clean(filters.state), lga: clean(filters.lga), area: clean(filters.city),
    // Landing pages (/for-rent/2-bedroom-apartments/lagos/yaba): exact area and exact bedroom count.
    areaExact: clean((filters as any).areaExact), bedrooms: Number((filters as any).bedroomsExact) > 0 ? Number((filters as any).bedroomsExact) : undefined,
    minPrice: filters.min ? Math.round(Number(filters.min) * 100) : undefined,
    maxPrice: filters.max ? Math.round(Number(filters.max) * 100) : undefined,
    beds: Number(filters.bedrooms) > 0 ? Number(filters.bedrooms) : undefined,
    baths: Number(filters.bathrooms) > 0 ? Number(filters.bathrooms) : undefined,
    parking: Number(filters.parkings ?? filters.garages) > 0 ? true : undefined,
    verified: filters.verified === "true" || filters.verified === "verified" ? true : undefined,
    sort: SORT[String(filters.sortBy ?? "")] ?? "newest",
    ...boxAround(filters.location?.coordinates as any),
  };
}

export async function getProperties({
  filters = {},
  limit = 20,
  page = 1,
}: {
  filters?: Partial<SearchPropertySchemaType & { sortBy: string }>;
  limit?: number;
  page?: number;
}) {
  try {
    const { properties: rows, total } = await api("/properties", { query: searchQuery(filters, limit, page), revalidate: LIST_TTL });
    return { properties: mapList(rows).map(toCard) as any[], total: typeof total === "number" ? total : null };
  } catch (err: any) {
    console.error("getProperties failed:", err.message);
    return { properties: [] as any[], total: null };
  }
}

export async function getRandomPropertyImages(limit = 5) {
  try {
    const { properties } = await api("/properties", { query: { limit: Math.max(limit * 3, 15) }, revalidate: LIST_TTL * 5 });
    const all = (properties as any[]).flatMap((p) => (p.property_media ?? []).filter((m: any) => (m.media_type ?? "image") === "image").map((m: any) => m.url as string));
    const picked = all.sort(() => 0.5 - Math.random()).slice(0, limit);
    if (picked.length < limit) picked.push(..._properties.map((p) => p.image).slice(0, limit - picked.length));
    return { success: true, data: picked };
  } catch (err: any) {
    return { success: true, data: _properties.map((p) => p.image).slice(0, limit), message: err.message };
  }
}

export type GalleryImage = {
  url: string; title: string; href: string | null;
  /** Listing details for the gallery's filters and the photo viewer (absent on the stock fallback photos). */
  listingId?: string; listedIn?: string; area?: string; state?: string; price?: number; period?: string | null; beds?: number; baths?: number; verified?: boolean;
};

/** Photos from live listings (up to 4 each), each linking to its listing. Falls back to stock photos when there are none yet. */
export async function getGalleryImages(limit = 60): Promise<GalleryImage[]> {
  const stock = _properties.map((p) => ({ url: p.image, title: "RentCreeb home", href: null }));
  try {
    const { properties } = await api("/properties", { query: { limit: 50 }, revalidate: LIST_TTL * 5 });
    const images: GalleryImage[] = (properties as any[]).flatMap((p) =>
      [...(p.property_media ?? [])]
        .filter((m: any) => (m.media_type ?? "image") === "image" && m.url)
        .sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0))
        .slice(0, 4)
        .map((m: any) => ({
          url: m.url as string, title: p.title ?? "RentCreeb listing", href: propertyPath({ id: p.id, title: p.title, city: p.area ?? p.city }),
          listingId: p.id, listedIn: p.listed_in ?? (p.price_period === "outright" ? "for-sale" : "for-rent"),
          area: p.area ?? p.city ?? "", state: p.state ?? "", price: Math.round(Number(p.price_kobo ?? 0) / 100), period: p.price_period ?? null,
          beds: p.bedrooms ?? 0, baths: p.bathrooms ?? 0, verified: !!p.is_verified,
        })),
    );
    return (images.length ? images : stock).slice(0, limit);
  } catch {
    return stock;
  }
}
