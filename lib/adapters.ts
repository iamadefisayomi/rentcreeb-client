/**
 * Converts between the RentCreeb backend (Supabase rows, money in kobo, snake_case) and the shapes the website UI
 * was built on (the old MongoDB documents: `_id`, `userId`, naira prices, camelCase). Keeping the old shapes means
 * the pages and components did not have to change.
 */

const titleCase = (s?: string | null) => (s ? s.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "");

// ── Users ──
export type WebUser = {
  id: string;
  _id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  username: string | null;
  phone: string;
  whatsapp: string;
  gender: string;
  /** Website account type: "renter" (tenant) or "agent" (agents, landlords, estate managers). */
  accountType: "renter" | "agent";
  /** "admin" for RentCreeb staff, otherwise the backend role (tenant, agent, landlord…). */
  role: string;
  /** Backend role and verification, for pages that need them. */
  backendRole: string;
  ninVerified: boolean;
  phoneVerified: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
};

export const LISTER_ROLES = ["agent", "landlord", "estate_manager"];

export function toWebUser(p: any, opts: { emailVerified?: boolean } = {}): WebUser | null {
  if (!p) return null;
  const name = [p.first_name, p.last_name].filter(Boolean).join(" ").trim();
  return {
    id: p.id,
    _id: p.id,
    name: name || p.username || (p.email ? String(p.email).split("@")[0] : "RentCreeb user"),
    email: p.email ?? "",
    emailVerified: opts.emailVerified ?? true,
    image: p.avatar_url ?? null,
    username: p.username ?? null,
    phone: p.phone ?? "",
    whatsapp: p.whatsapp ?? "",
    gender: p.gender ?? "",
    accountType: LISTER_ROLES.includes(p.role) ? "agent" : "renter",
    role: p.role,
    backendRole: p.role,
    ninVerified: !!p.nin_verified,
    phoneVerified: !!p.phone_verified,
    onboardingCompleted: !!p.onboarding_completed,
    createdAt: p.created_at,
    updatedAt: p.updated_at ?? p.created_at,
  };
}

/** A public profile embedded in a listing / review / chat (`userId` after a Mongo populate). */
export const toWebPerson = (p: any) =>
  p
    ? {
        _id: p.id,
        id: p.id,
        name: [p.first_name, p.last_name].filter(Boolean).join(" ").trim() || p.username || "RentCreeb user",
        email: p.email ?? "",
        username: p.username ?? null,
        image: p.avatar_url ?? null,
        avatar: p.avatar_url ?? null,
        role: p.role,
        verified: !!p.nin_verified,
        rating: p.rating_avg ?? null,
      }
    : null;

// ── Listings ──
const PERIOD_TO_FREQ: Record<string, string | null> = { year: "yearly", month: "monthly", night: "nightly", outright: null };
/** Website types → the app's property types (anything else is kept in web_details and shown as typed). */
const TYPE_MAP: Record<string, string> = {
  apartment: "apartment", flat: "apartment", condo: "apartment", penthouse: "apartment", loft: "apartment",
  duplex: "duplex", townhouse: "terrace", terrace: "terrace", bungalow: "bungalow", studio: "studio",
  "self contain": "self-contain", "self-contain": "self-contain", house: "duplex", villa: "duplex", cottage: "bungalow",
  hall: "commercial", "event center": "commercial", office: "commercial", shop: "commercial", warehouse: "commercial",
  commercial: "commercial", land: "land",
};
const AMENITY_GROUPS = ["general", "indoor", "outdoor", "climate", "recreation", "kitchen"] as const;

export function toWebProperty(p: any, owner?: any) {
  if (!p) return null;
  const wd = (p.web_details ?? {}) as Record<string, any>;
  const media = [...(p.property_media ?? [])].sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0));
  const images = media.filter((m: any) => (m.media_type ?? "image") === "image").map((m: any) => m.url);
  const hasCoords = typeof p.lat === "number" && typeof p.lng === "number";
  const live = ["approved", "rented"].includes(p.status);
  return {
    _id: p.id,
    id: p.id,
    // Paid placement (migration 047): cards label these Sponsored / Featured / Premium.
    sponsored: !!p.sponsored, promotion: p.promotion ?? null,
    slug: p.slug || p.id,
    title: p.title ?? "",
    description: p.description ?? "",
    type: wd.type ?? titleCase(p.property_type),
    listedIn: p.listed_in ?? wd.listedIn ?? (p.price_period === "outright" ? "for-sale" : "for-rent"),
    status: wd.status ?? (p.status === "rented" ? "Rented" : "Available"),
    backendStatus: p.status,
    paymentFrequency: wd.paymentFrequency ?? PERIOD_TO_FREQ[p.price_period] ?? null,
    price: typeof wd.price === "number" ? wd.price : Math.round(Number(p.price_kobo ?? 0) / 100),
    taxRate: wd.taxRate ?? 0,
    bedrooms: p.bedrooms ?? 0,
    bathrooms: p.bathrooms ?? 0,
    kitchens: wd.kitchens ?? 1,
    parking: wd.parking ?? p.parking_spaces ?? (p.parking ? 1 : 0),
    yearBuilt: p.year_built ?? wd.yearBuilt ?? null,
    floorArea: wd.floorArea ?? p.size_sqm ?? null,
    landArea: wd.landArea ?? null,
    furnished: wd.furnished ?? null,
    floorNumber: wd.floorNumber ?? null,
    totalFloors: wd.totalFloors ?? null,
    propertyCondition: wd.propertyCondition ?? null,
    orientation: wd.orientation ?? null,
    country: wd.country ?? "nigeria",
    state: p.state ?? wd.state ?? "",
    lga: wd.lga ?? "",
    city: wd.city ?? p.area ?? p.city ?? "",
    zip: wd.zip ?? "",
    address: p.address ?? "",
    landmark: p.landmark ?? null,
    location: hasCoords ? { type: "Point", coordinates: [p.lng, p.lat] } : null,
    waterSupply: wd.waterSupply ?? null,
    electricity: wd.electricity ?? null,
    videoLink: p.video_urls?.[0] ?? wd.videoLink ?? null,
    videoFrom: wd.videoFrom ?? "youtube",
    images,
    floorPlan: wd.floorPlan ?? [],
    brochure: wd.brochure ?? null,
    general: wd.general ?? p.amenities ?? [],
    indoor: wd.indoor ?? [],
    outdoor: wd.outdoor ?? [],
    climate: wd.climate ?? [],
    recreation: wd.recreation ?? [],
    kitchen: wd.kitchen ?? [],
    safety: wd.safety ?? p.security_features ?? [],
    special: wd.special ?? [],
    tags: wd.tags ?? [],
    availableFrom: wd.availableFrom ?? null,
    availableTo: wd.availableTo ?? null,
    constructionStatus: wd.constructionStatus ?? null,
    handoverDate: wd.handoverDate ?? null,
    ownerName: wd.ownerName ?? null,
    ownerContact: wd.ownerContact ?? null,
    deedNumber: wd.deedNumber ?? p.title_document ?? null,
    isVerified: !!p.is_verified,
    priority: wd.priority ?? 0,
    views: p.views ?? wd.views ?? 0,
    inquiries: wd.inquiries ?? 0,
    published: p.status !== "unlisted" && p.status !== "archived",
    userId: owner ? toWebPerson(owner) : p.owner_id,
    favorites: wd.favorites ?? 0,
    isAvailable: live && p.status !== "rented",
    isFeatured: !!wd.isFeatured,
    isApproved: live,
    approvedAt: null,
    isDeleted: p.status === "archived",
    averageRating: p.rating ?? 0,
    reviewCount: p.reviewCount ?? 0,
    inspectionFee: p.inspection_fee_kobo != null ? Math.round(Number(p.inspection_fee_kobo) / 100) : null,
    rejectionReason: p.rejection_reason ?? null,
    createdAt: p.created_at,
    updatedAt: p.updated_at ?? p.created_at,
  };
}

const num = (v: unknown) => (v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v));
const iso = (v: unknown) => (v ? new Date(v as any).toISOString() : null);

/** Website listing form → POST/PATCH /properties body (images are uploaded first and passed as URLs). */
export function fromWebProperty(d: Record<string, any>, imageUrls?: string[]) {
  const freq = d.paymentFrequency as string | undefined;
  const listedIn = (["for-rent", "for-sale", "short-let"].includes(d.listedIn) ? d.listedIn : d.listedIn === "sale" || d.listedIn === "buy" ? "for-sale" : "for-rent") as string;
  const price = num(d.price);
  // The app shows rent per year or per month: quarterly rent is shown as its yearly total, the exact figure stays in web_details.
  const priceKobo = price !== undefined ? Math.round((freq === "quarterly" ? price * 4 : price) * 100) : undefined;
  const pricePeriod = listedIn === "for-sale" ? "outright" : freq === "monthly" ? "month" : "year";
  const amenities = [...new Set(AMENITY_GROUPS.flatMap((g) => (Array.isArray(d[g]) ? d[g] : [])).filter(Boolean).map(String))].slice(0, 60);
  const tags = Array.isArray(d.tags) ? d.tags : typeof d.tags === "string" ? d.tags.split(/[\s,]+/) : [];
  const coords = d.location?.coordinates;
  const webDetails: Record<string, unknown> = {
    type: d.type, listedIn, status: d.status, paymentFrequency: freq ?? null, price, taxRate: num(d.taxRate) ?? 0,
    kitchens: num(d.kitchens), parking: num(d.parking), floorArea: num(d.floorArea), landArea: num(d.landArea),
    furnished: d.furnished ?? null, floorNumber: num(d.floorNumber), totalFloors: num(d.totalFloors),
    propertyCondition: d.propertyCondition ?? null, orientation: d.orientation ?? null, country: d.country ?? "nigeria",
    state: d.state, lga: d.lga, city: d.city, zip: d.zip ?? "", waterSupply: d.waterSupply ?? null, electricity: d.electricity ?? null,
    videoLink: d.videoLink ?? null, videoFrom: d.videoFrom ?? null, floorPlan: (d.floorPlan ?? []).filter((x: unknown) => typeof x === "string"),
    brochure: d.brochure ?? null, ...Object.fromEntries(AMENITY_GROUPS.map((g) => [g, d[g] ?? []])), safety: d.safety ?? [], special: d.special ?? [],
    tags: [...new Set(tags.map((t: unknown) => String(t).trim().toLowerCase()).filter(Boolean))],
    availableFrom: iso(d.availableFrom), availableTo: iso(d.availableTo), constructionStatus: d.constructionStatus ?? null, handoverDate: iso(d.handoverDate),
    ownerName: d.ownerName ?? null, ownerContact: d.ownerContact ?? null, deedNumber: d.deedNumber ?? null,
  };
  for (const k of Object.keys(webDetails)) if (webDetails[k] === undefined) delete webDetails[k];
  const body: Record<string, unknown> = {
    title: d.title, description: d.description, address: d.address,
    area: d.city || d.lga || undefined, city: titleCase(d.state) || "Lagos", state: titleCase(d.state) || "Lagos",
    lat: Array.isArray(coords) && coords.length === 2 ? Number(coords[1]) : undefined,
    lng: Array.isArray(coords) && coords.length === 2 ? Number(coords[0]) : undefined,
    priceKobo, pricePeriod,
    propertyType: TYPE_MAP[String(d.type ?? "").toLowerCase()] ?? (d.type ? String(d.type).toLowerCase().replace(/\s+/g, "_") : undefined),
    bedrooms: num(d.bedrooms), bathrooms: num(d.bathrooms),
    sizeSqm: num(d.floorArea) && Number(d.floorArea) > 0 ? Number(d.floorArea) : undefined,
    parking: (num(d.parking) ?? 0) > 0, parkingSpaces: num(d.parking),
    yearBuilt: num(d.yearBuilt) && Number(d.yearBuilt) >= 1900 && Number(d.yearBuilt) <= 2100 ? Number(d.yearBuilt) : undefined,
    amenities, securityFeatures: Array.isArray(d.safety) ? d.safety.slice(0, 12).map((s: unknown) => String(s).slice(0, 40)) : undefined,
    videoUrls: d.videoLink ? [d.videoLink] : undefined,
    listedIn, webDetails,
  };
  if (imageUrls) body.media = imageUrls.map((url) => ({ url, type: "image" }));
  if (d.published === false) body.publish = false;
  for (const k of Object.keys(body)) if (body[k] === undefined) delete body[k];
  return body;
}

// ── Reviews ──
export const toWebReview = (r: any) => ({
  _id: r.id,
  id: r.id,
  propertyId: r.property_id,
  userId: toWebPerson(r.reviewer ?? r.profiles ?? null) ?? r.reviewer_id,
  rating: r.rating,
  message: r.comment ?? "",
  reply: r.reply ?? null,
  repliedAt: r.replied_at ?? null,
  helpfulCount: r.helpful_count ?? 0,
  isApproved: !r.hidden,
  createdAt: r.created_at,
  updatedAt: r.replied_at ?? r.created_at,
});

// ── Chats ──
export function toWebMessage(m: any, chatId: string, people: Record<string, any>, me: string) {
  const sender = people[m.sender_id] ?? { _id: m.sender_id, name: "", image: null };
  const receiverId = Object.keys(people).find((id) => id !== m.sender_id) ?? me;
  const receiver = people[receiverId] ?? { _id: receiverId, name: "", image: null };
  const seen = !!m.read_at;
  return {
    _id: m.id,
    chatId,
    sender: { _id: sender._id, name: sender.name, image: sender.image },
    receiver: { _id: receiver._id, name: receiver.name, image: receiver.image },
    // Private attachments (chat-files) carry a name/type and a short-lived signed link; older ones are a public URL.
    content: m.body ?? (m.attachment_url && !m.attachment_path ? m.attachment_url : ""),
    messageType: m.attachment_path ? (m.attachment_type?.startsWith?.("image/") ? "image" : "file") : m.attachment_url && !m.body ? "image" : "text",
    attachmentUrl: m.attachment_url ?? null,
    attachment: m.attachment_path ? { name: m.attachment_name ?? "File", type: m.attachment_type ?? "", size: m.attachment_size ?? null } : null,
    status: seen ? "seen" : "sent",
    seenBy: seen ? [{ userId: receiver._id, seenAt: m.read_at }] : [],
    createdAt: m.created_at,
    updatedAt: m.read_at ?? m.created_at,
  };
}

export function toWebChat(c: any, me: any) {
  const meP = { _id: me.id, name: me.name, image: me.image };
  const other = c.other ? { _id: c.other.id, name: [c.other.first_name, c.other.last_name].filter(Boolean).join(" ") || "RentCreeb", image: c.other.avatar_url ?? null } : { _id: "support", name: "RentCreeb", image: null };
  const people = { [meP._id]: meP, [other._id]: other };
  return {
    _id: c.id,
    participants: [meP, other],
    propertyId: c.context?.propertyId ? { _id: c.context.propertyId, title: c.context.title, slug: c.context.slug ?? c.context.propertyId } : undefined,
    context: c.context ?? null,
    contextType: c.contextType,
    closed: !!c.closed,
    lastMessage: c.lastMessage ? toWebMessage(c.lastMessage, c.id, people, me.id) : undefined,
    unreadCount: c.unreadCount ?? 0,
    isGroup: false,
    createdAt: c.lastMessage?.created_at ?? null,
    updatedAt: c.lastMessage?.created_at ?? null,
  };
}
