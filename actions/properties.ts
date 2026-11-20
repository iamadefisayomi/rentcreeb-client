"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { errorMessage } from "@/constants";
import { NewPropertySchemaType } from "@/sections/dashboard/formSchemas";
import { SearchPropertySchemaType } from "@/sections/SearchForms/formSchemas";
import { _properties } from "@/_data/images";
import { api, ApiError } from "@/lib/backend";
import { fromWebProperty, toWebProperty } from "@/lib/adapters";
import { uploadImages } from "@/lib/uploads";

/**
 * Listings now live in the RentCreeb backend (Supabase + Bunny), shared with the app. Functions keep their old
 * names, arguments and return shapes; results are converted to the old document shape by lib/adapters.
 */

const isNewImage = (img: unknown): img is string | File => (typeof img === "string" && img.startsWith("data:")) || (typeof File !== "undefined" && img instanceof File);
const isUrl = (img: unknown): img is string => typeof img === "string" && /^https?:\/\//.test(img);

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

// ------------------------- READ -------------------------
export async function getPropertyById(propertyId: string) {
  try {
    const { property, agent, reviewsSummary } = await api(`/properties/${encodeURIComponent(propertyId)}`);
    const data = toWebProperty({ ...property, rating: reviewsSummary?.average, reviewCount: reviewsSummary?.count }, agent);
    return { success: true, data };
  } catch (err: any) {
    if (err instanceof ApiError && err.status === 404) return { success: false, data: null, message: "Property not found" };
    return errorMessage(err.message);
  }
}

const mapList = (list: any[] = []) => list.map((p) => toWebProperty(p, p.owner)).filter(Boolean) as any[];

export async function getPropertyByUserId(userId: string) {
  try {
    const { properties } = await api("/properties", { query: { owner: userId, limit: 50, withOwner: true } });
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
    page, limit, withOwner: true,
    // The listing pages pass "listenIn" (sic); accept both spellings.
    listedIn: LISTED[String(clean(filters.listedIn ?? (filters as any).listenIn) ?? "").toLowerCase()],
    type: type ? TYPE[type] ?? type : undefined,
    state: clean(filters.state), lga: clean(filters.lga), area: clean(filters.city),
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
    const { properties: rows } = await api("/properties", { query: searchQuery(filters, limit, page) });
    const properties = mapList(rows);
    if (page !== 1 || !properties.length) return { properties, recommended: [], similarProperties: [] };

    const base = rows[0];
    const [rec, sim] = await Promise.all([
      api("/properties", { query: { limit: 11, withOwner: true, area: base.area ?? undefined, state: base.area ? undefined : base.state } }).catch(() => ({ properties: [] })),
      api("/properties", {
        query: { limit: 11, withOwner: true, type: base.property_type, minPrice: Math.round(base.price_kobo * 0.8), maxPrice: Math.round(base.price_kobo * 1.2), ...(typeof base.lat === "number" ? boxAround([base.lng, base.lat], 8) : {}) },
      }).catch(() => ({ properties: [] })),
    ]);
    return {
      properties,
      recommended: mapList(rec.properties.filter((p: any) => p.id !== base.id)).slice(0, 10),
      similarProperties: mapList(sim.properties.filter((p: any) => p.id !== base.id)).slice(0, 10),
    };
  } catch (err: any) {
    console.error("getProperties failed:", err.message);
    return { properties: [], recommended: [], similarProperties: [] };
  }
}

export async function getSimilarProperties(propertyId: string, limit = 10) {
  try {
    const { similar } = await api(`/properties/${encodeURIComponent(propertyId)}`);
    return mapList(similar ?? []).slice(0, limit);
  } catch {
    return [];
  }
}

export async function getRandomPropertyImages(limit = 5) {
  try {
    const { properties } = await api("/properties", { query: { limit: Math.max(limit * 3, 15) } });
    const all = (properties as any[]).flatMap((p) => (p.property_media ?? []).filter((m: any) => (m.media_type ?? "image") === "image").map((m: any) => m.url as string));
    const picked = all.sort(() => 0.5 - Math.random()).slice(0, limit);
    if (picked.length < limit) picked.push(..._properties.map((p) => p.image).slice(0, limit - picked.length));
    return { success: true, data: picked };
  } catch (err: any) {
    return { success: true, data: _properties.map((p) => p.image).slice(0, limit), message: err.message };
  }
}

export async function getExploreProperties(excludeIds: string[] = [], limit = 4) {
  try {
    const skip = new Set(excludeIds);
    const { properties } = await api("/properties", { query: { limit: Math.min(limit + skip.size, 50), withOwner: true } });
    return { success: true, properties: mapList(properties.filter((p: any) => !skip.has(p.id))).slice(0, limit) };
  } catch (err: any) {
    return errorMessage(err.message || "Failed to fetch explore properties.");
  }
}
