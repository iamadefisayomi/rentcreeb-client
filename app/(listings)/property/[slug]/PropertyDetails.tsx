import Link from "next/link";
import BaseLayout from "@/sections/layout";
import PropertyLayout from "@/sections/property/propertyLayout";
import StartMessageAndBookInspection from "@/sections/messages/StartMessageAndBookInspection";
import type { NearbyPlace } from "@/actions/properties";
import PhotoGrid from "./PhotoGrid";
import Neighbourhood from "./Neighbourhood";
import PropertyReviews, { type PropertyReview } from "./PropertyReviews";
import TrustCentre from "@/sections/trust/TrustCentre";
import type { ListingTrust } from "@/actions/trust";
import { MoveInCost } from "@/sections/tenant/Tenant";
import CdnImg from "@/components/CdnImg";

/** Listing page (Figma "Property Detail"): photo + facilities, details, neighbourhood, photos, reviews, similar listings. */
export default function PropertyDetails({ property, reviews, trust, moveIn }: { property: any; reviews: PropertyReview[]; trust?: ListingTrust | null; moveIn?: any }) {
  const images: string[] = (property?.images ?? []).filter((i: unknown): i is string => typeof i === "string");
  const agent = typeof property?.userId === "object" ? property.userId : null;
  const nearby: NearbyPlace[] = property?.nearby ?? [];
  const similar: any[] = property?.similar ?? [];
  const coords = property?.location?.coordinates as [number, number] | undefined;

  const facilities = [
    { icon: "bed", label: `${property?.bedrooms ?? 0} ${property?.bedrooms === 1 ? "Bed" : "Beds"}` },
    { icon: "bath", label: `${property?.bathrooms ?? 0} ${property?.bathrooms === 1 ? "Bathroom" : "Bathrooms"}` },
    property?.floorArea ? { icon: "square-meters", label: `${property.floorArea} m²` } : null,
    { icon: "car", label: Number(property?.parking) > 0 ? "Parking" : "No parking" },
  ].filter(Boolean) as { icon: string; label: string }[];

  return (
    <BaseLayout>
      <div className="w-full bg-[#f8f9ff]">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-10 px-4 pb-16 pt-8 md:gap-16 md:pt-16 xl:px-0">
          {/* Row 1: cover photo with the facilities bar overlapping its bottom edge */}
          <section className="flex w-full flex-col items-center">
            <div className="relative h-[240px] w-full overflow-hidden rounded-2xl bg-[#1c1d38] sm:h-[340px] md:h-[440px] md:rounded-3xl">
              {images[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <CdnImg w={1200} priority src={images[0]} alt={property?.title ?? "Property photo"} className="h-full w-full object-cover" />
              )}
            </div>
            <div className="relative -mt-9 flex w-[calc(100%-24px)] max-w-[860px] flex-wrap items-center justify-center gap-y-3 rounded-2xl border-[8px] border-[#f8f9ff] bg-[#1c1d38] px-4 py-3 md:h-[76px] md:flex-nowrap md:gap-5 md:px-8 md:py-4">
              {facilities.map((f, i) => (
                <div key={f.icon} className="flex basis-1/2 items-center md:flex-1 md:basis-auto">
                  {i > 0 && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src="/property-detail/divider-vertical.svg" alt="" width={2} height={54} className="mr-5 hidden h-8 w-[2px] md:block" />
                  )}
                  <div className="flex flex-1 items-center justify-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/property-detail/${f.icon}.svg`} alt="" width={44} height={44} className="size-6 md:size-7" />
                    <span className="whitespace-nowrap text-xs font-medium leading-none text-[#fcfdfe] md:text-sm">{f.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Row 2: details on the left, photo grid on the right */}
          <section className="grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-10">
            <div className="flex w-full flex-col gap-7">
              <div className="flex w-full flex-col gap-4">
                {agent && (
                  <div className="flex items-center gap-0.5 text-xs">
                    <span className="text-[#585b8b]">Agent:</span>
                    <span className="ml-1 font-medium text-[#323460]">{agent.name}</span>
                    {agent.verified && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src="/property-detail/verified.svg" alt="Verified by NIMC" title="Verified by NIMC" width={24} height={24} className="size-4" />
                    )}
                  </div>
                )}

                {property?.address && (
                  <Link
                    href={coords ? `/map?lat=${coords[1]}&lon=${coords[0]}` : "/map"}
                    className="inline-flex h-9 max-w-full items-center gap-1.5 self-start rounded-lg bg-[#e4e7fd] py-2 pl-2.5 pr-3 transition-colors hover:bg-[#dbdffb]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/property-detail/map-pin.svg" alt="" width={20} height={20} className="size-4 shrink-0" />
                    <span className="truncate text-xs font-medium capitalize text-[#323460]">{property.address}</span>
                  </Link>
                )}

                <h1 className="text-2xl font-semibold capitalize leading-tight text-[#1c1d38]">{property?.title}</h1>
                {property?.description && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[#585b8b]">{property.description}</p>
                )}
              </div>

              <Price amount={Number(property?.price ?? 0)} frequency={property?.paymentFrequency} listedIn={property?.listedIn} />
              {moveIn && <MoveInCost data={moveIn} propertyId={property._id} />}

              {property?.listedIn === "short-let" ? (
                // Shortlets are booked by the night with dates, guests and online payment.
                <Link href={`/stays/${property?._id}`} className="flex h-11 items-center justify-center rounded-lg bg-primary text-xs font-medium text-white hover:bg-primary/90">Check dates and book this stay</Link>
              ) : <StartMessageAndBookInspection propertyId={property?._id} agentEmail={agent?.email ?? ""} />}

              {nearby.length > 0 && <Neighbourhood places={nearby} area={property?.city || property?.state || ""} />}
            </div>

            <PhotoGrid images={images} title={property?.title ?? "Property"} />
            <TrustCentre trust={trust ?? null} title={property?.title} />
          </section>
        </div>

        <PropertyReviews propertyId={property?._id} propertySlug={property?.slug} agentId={agent?._id ?? null} agent={agent} reviews={reviews} />

        {similar.length > 0 && (
          <section className="w-full bg-[#f8f9ff] px-4 py-12 md:py-20 xl:px-0">
            <div className="mx-auto flex w-full max-w-[1240px] flex-col items-center gap-8">
              <SectionTitle kicker="Explore Properties" title="Similar Properties" />
              <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {similar.map((p) => <PropertyLayout key={p._id} property={p} />)}
              </div>
            </div>
          </section>
        )}
      </div>
    </BaseLayout>
  );
}

export function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <p className="text-xs font-medium uppercase text-primary">{kicker}</p>
      <h2 className="text-2xl font-semibold capitalize text-[#1c1d38] md:text-3xl">{title}</h2>
    </div>
  );
}

const PERIOD: Record<string, string> = { yearly: "/year", monthly: "/month", quarterly: "/quarter", weekly: "/week", daily: "/night", nightly: "/night" };

/** "₦7M /year": compact naira amount; rentals show their payment period, sales none. */
function Price({ amount, frequency, listedIn }: { amount: number; frequency?: string | null; listedIn?: string }) {
  const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 }).format(amount);
  const period = listedIn === "for-sale" ? "" : PERIOD[String(frequency ?? "yearly")] ?? "";
  return (
    <p className="flex items-end gap-0.5 whitespace-nowrap" aria-label={`₦${amount.toLocaleString("en-NG")}${period ? ` per ${period.slice(1)}` : ""}`}>
      <span className="text-2xl font-semibold leading-none text-[#1c1d38] md:text-3xl">₦{compact}</span>
      {period && <span className="text-[11px] leading-none text-[#8589bb]">{period}</span>}
    </p>
  );
}
