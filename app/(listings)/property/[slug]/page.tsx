import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PropertyDetails from "./PropertyDetails";
import type { PropertyReview } from "./PropertyReviews";
import { getPropertyById } from "@/actions/properties";
import { getReviews } from "@/actions/reviews";
import { getListingTrust } from "@/actions/trust";
import { getMoveInCost } from "@/actions/tenant";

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

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await loadProperty(slug, tokenOf(await searchParams));
  const where = [p.city, p.state].filter(Boolean).join(", ");
  return {
    title: `${p.title}${where ? ` in ${where}` : ""} | RentCreeb`,
    description: String(p.description ?? "").slice(0, 160) || undefined,
    openGraph: p.images?.[0] ? { images: [p.images[0]] } : undefined,
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const k = tokenOf(await searchParams);
  // Listing addresses are usually the listing id: then the reviews load at the same time as the listing.
  const early = UUID.test(slug) ? getReviews(slug) : null;
  const property = await loadProperty(slug, k);
  const reviews = ((await (early ?? getReviews(property._id))).data ?? []) as PropertyReview[];
  const [trust, moveIn] = await Promise.all([getListingTrust(property._id), property.listedIn === "for-rent" ? getMoveInCost(property._id) : null]);
  return <PropertyDetails property={property} reviews={reviews} trust={trust} moveIn={moveIn} />;
}
