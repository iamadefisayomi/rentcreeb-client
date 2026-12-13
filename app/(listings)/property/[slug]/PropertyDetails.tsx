import Link from "next/link";
import {
  ArrowLeft, BadgeCheck, Bath, BedDouble, Building2, CalendarDays, Car, Droplets, Eye, FileText, Hammer, Home, Layers,
  Map as MapIcon, MapPin, PlayCircle, Ruler, ShieldCheck, Sofa, Star, Zap,
} from "lucide-react";
import BaseLayout from "@/sections/layout";
import PropertyLayout from "@/sections/property/propertyLayout";
import LoveButton from "@/sections/property/LoveButton";
import StartMessageAndBookInspection from "@/sections/messages/StartMessageAndBookInspection";
import type { NearbyPlace } from "@/actions/properties";
import PhotoGrid from "./PhotoGrid";
import Neighbourhood from "./Neighbourhood";
import ShareButton from "./ShareButton";
import PropertyReviews, { type PropertyReview } from "./PropertyReviews";
import TrustCentre from "@/sections/trust/TrustCentre";
import type { ListingTrust } from "@/actions/trust";
import { MoveInCost } from "@/sections/tenant/Tenant";
import CdnImg from "@/components/CdnImg";
import { cn } from "@/lib/utils";

const LISTED: Record<string, { label: string; back: string; href: string }> = {
  "for-rent": { label: "For rent", back: "Homes for rent", href: "/for-rent" },
  "for-sale": { label: "For sale", back: "Homes for sale", href: "/for-sale" },
  "short-let": { label: "Short let", back: "Short lets", href: "/short-let" },
};
const PERIOD: Record<string, string> = { yearly: "year", monthly: "month", quarterly: "quarter", weekly: "week", daily: "night", nightly: "night" };
const AMENITY_GROUPS: { key: string; label: string }[] = [
  { key: "general", label: "General" }, { key: "indoor", label: "Indoor" }, { key: "outdoor", label: "Outdoor" }, { key: "kitchen", label: "Kitchen" },
  { key: "climate", label: "Heating & cooling" }, { key: "safety", label: "Safety & security" }, { key: "recreation", label: "Leisure" }, { key: "special", label: "Special features" },
];

const naira = (n: number) => `₦${Math.round(Number(n) || 0).toLocaleString("en-NG")}`;
const words = (v: unknown) => String(v ?? "").replace(/[-_]+/g, " ").trim();
const dateOf = (v: unknown) => {
  if (!v) return null;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d;
};
/** Server-rendered per request, so "now" is the time of the request. */
const isPast = (d: Date) => d.getTime() <= new Date().getTime();
const nice = (d: Date) => d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

/** YouTube id from a watch / share / embed link, so the tour can load only when someone presses play. */
function youTubeId(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (/(^|\.)youtube\.com$/.test(u.hostname)) return u.searchParams.get("v") || u.pathname.match(/\/(embed|shorts)\/([\w-]{6,})/)?.[2] || null;
  } catch { /* not a URL */ }
  return null;
}

/** Listing page: photos, the key facts, details and amenities, location and neighbourhood on the left; price and actions on the right. */
export default function PropertyDetails({ property, reviews, trust, moveIn }: { property: any; reviews: PropertyReview[]; trust?: ListingTrust | null; moveIn?: any }) {
  const p = property ?? {};
  const images: string[] = (p.images ?? []).filter((i: unknown): i is string => typeof i === "string" && !!i);
  const agent = typeof p.userId === "object" ? p.userId : null;
  const nearby: NearbyPlace[] = p.nearby ?? [];
  const similar: any[] = p.similar ?? [];
  const coords = p.location?.coordinates as [number, number] | undefined;
  const listed = LISTED[p.listedIn] ?? LISTED["for-rent"];
  const forSale = p.listedIn === "for-sale";
  const shortLet = p.listedIn === "short-let";
  const per = forSale ? null : PERIOD[String(p.paymentFrequency ?? (shortLet ? "nightly" : "yearly")).toLowerCase()] ?? "year";
  const size = Number(p.floorArea) || null;
  const land = Number(p.landArea) || null;
  const rating = Number(p.averageRating) || 0;
  const reviewCount = Number(p.reviewCount) || 0;
  // Address first, then only the area / LGA / state it doesn't already mention.
  const locationLine = [p.address, p.city, p.lga, p.state].filter(Boolean).map(words)
    .reduce((acc: string[], part: string) => (acc.join(", ").toLowerCase().includes(part.toLowerCase()) ? acc : [...acc, part]), []).join(", ");
  const available = dateOf(p.availableFrom);
  const updated = dateOf(p.updatedAt);
  const video = youTubeId(p.videoLink);
  const rented = p.backendStatus === "rented";

  const facts = [
    { icon: BedDouble, label: "Bedrooms", value: p.bedrooms ? String(p.bedrooms) : null },
    { icon: Bath, label: "Bathrooms", value: p.bathrooms ? String(p.bathrooms) : null },
    { icon: Ruler, label: "Floor area", value: size ? `${size.toLocaleString("en-NG")} m²` : null },
    { icon: Layers, label: "Land", value: land ? `${land.toLocaleString("en-NG")} m²` : null },
    { icon: Car, label: "Parking", value: Number(p.parking) > 0 ? `${p.parking} space${Number(p.parking) === 1 ? "" : "s"}` : null },
    { icon: Sofa, label: "Furnishing", value: p.furnished ? words(p.furnished) : null },
  ].filter((f) => f.value);

  const details = [
    { icon: Home, label: "Property type", value: p.type ? words(p.type) : null },
    { icon: Building2, label: "Listed", value: listed.label },
    { icon: Hammer, label: "Condition", value: p.propertyCondition ? words(p.propertyCondition) : null },
    { icon: CalendarDays, label: "Year built", value: p.yearBuilt ? String(p.yearBuilt) : null },
    { icon: Layers, label: "Floor", value: p.floorNumber != null && p.floorNumber !== "" ? `${p.floorNumber}${p.totalFloors ? ` of ${p.totalFloors}` : ""}` : p.totalFloors ? `${p.totalFloors} floors` : null },
    { icon: Droplets, label: "Water", value: p.waterSupply ? words(p.waterSupply) : null },
    { icon: Zap, label: "Electricity", value: p.electricity ? words(p.electricity) : null },
    { icon: Building2, label: "Construction", value: p.constructionStatus ? words(p.constructionStatus) : null },
    { icon: CalendarDays, label: "Handover", value: dateOf(p.handoverDate) ? nice(dateOf(p.handoverDate)!) : null },
    { icon: FileText, label: "Title document", value: forSale && p.deedNumber ? "On file" : null },
    { icon: MapPin, label: "Landmark", value: p.landmark ? String(p.landmark) : null },
  ].filter((d) => d.value);

  const amenityGroups = AMENITY_GROUPS
    .map((g) => ({ ...g, items: [...new Set(((p[g.key] ?? []) as unknown[]).filter((x): x is string => typeof x === "string" && !!x.trim()))] }))
    .filter((g) => g.items.length);
  const amenityTotal = amenityGroups.reduce((n, g) => n + g.items.length, 0);

  const badges = (
    <>
      <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-900 shadow">{listed.label}</span>
      {p.isVerified && <span className="flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-[11px] font-semibold text-white shadow"><BadgeCheck aria-hidden className="size-3.5" />Verified</span>}
      {rented && <span className="rounded-full bg-slate-900/85 px-3 py-1 text-[11px] font-semibold text-white shadow">{forSale ? "Sold" : "Let"}</span>}
    </>
  );

  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pb-24 pt-5 md:pt-8 lg:pb-16">
          {/* Top bar */}
          <div className="flex items-center justify-between gap-3">
            <Link href={listed.href} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-900">
              <ArrowLeft aria-hidden className="size-4" />{listed.back}
            </Link>
            <div className="flex items-center gap-2">
              <ShareButton title={p.title ?? "RentCreeb listing"} />
              <LoveButton propertyId={p._id} className="size-9 border" />
            </div>
          </div>

          <PhotoGrid images={images} title={p.title ?? "Property"} badges={badges} />

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Main column */}
            <div className="flex min-w-0 flex-col gap-6">
              <header className="flex flex-col gap-2">
                <h1 className="text-2xl font-semibold capitalize leading-tight text-slate-900 md:text-3xl">{p.title}</h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
                  {locationLine && <span className="flex items-center gap-1 capitalize"><MapPin aria-hidden className="size-3.5 text-slate-400" />{locationLine}</span>}
                  {reviewCount > 0 && rating > 0 && (
                    <a href="#reviews" className="flex items-center gap-1 hover:underline">
                      <Star aria-hidden className="size-3.5 fill-amber-400 text-amber-400" /><b className="text-slate-900">{rating.toFixed(1)}</b> ({reviewCount} review{reviewCount === 1 ? "" : "s"})
                    </a>
                  )}
                  {Number(p.views) > 0 && <span className="flex items-center gap-1"><Eye aria-hidden className="size-3.5 text-slate-400" />{Number(p.views).toLocaleString("en-NG")} views</span>}
                </div>
              </header>

              {facts.length > 0 && (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                  {facts.map(({ icon: Icon, label, value }) => (
                    <li key={label} className="flex flex-col gap-1 rounded-2xl border bg-white p-3">
                      <Icon aria-hidden className="size-4 text-primary" />
                      <span className={cn("text-sm font-semibold text-slate-900", label === "Furnishing" && "capitalize")}>{value}</span>
                      <span className="text-[10px] text-slate-500">{label}</span>
                    </li>
                  ))}
                </ul>
              )}

              {p.description && (
                <Card title="About this home">
                  <ReadMore text={String(p.description)} />
                </Card>
              )}

              {details.length > 0 && (
                <Card title="Property details">
                  <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                    {details.map(({ icon: Icon, label, value }) => (
                      <div key={label} className="flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
                        <dt className="flex items-center gap-2 text-[11px] text-slate-500"><Icon aria-hidden className="size-3.5" />{label}</dt>
                        <dd className="text-right text-xs font-medium capitalize text-slate-900">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </Card>
              )}

              {amenityGroups.length > 0 && (
                <Card title={`What this home offers`} aside={`${amenityTotal} feature${amenityTotal === 1 ? "" : "s"}`}>
                  <div className="flex flex-col gap-4">
                    {amenityGroups.map((g) => (
                      <div key={g.key} className="flex flex-col gap-2">
                        {amenityGroups.length > 1 && <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{g.label}</h3>}
                        <ul className="flex flex-wrap gap-1.5">
                          {g.items.map((a) => (
                            <li key={a} className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] capitalize text-slate-700">
                              <span aria-hidden className="size-1.5 rounded-full bg-primary" />{words(a)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {(video || p.videoLink) && (
                <Card title="Video tour">
                  {video ? (
                    <a href={`https://www.youtube.com/watch?v=${video}`} target="_blank" rel="noopener noreferrer"
                      className="group relative block aspect-video overflow-hidden rounded-2xl bg-slate-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`https://i.ytimg.com/vi/${video}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-slate-900 shadow-lg">
                          <PlayCircle aria-hidden className="size-5 text-red-600" />Watch on YouTube
                        </span>
                      </span>
                    </a>
                  ) : (
                    <a href={String(p.videoLink)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs font-medium text-primary underline underline-offset-2">
                      <PlayCircle aria-hidden className="size-4" />Watch the video tour
                    </a>
                  )}
                </Card>
              )}

              <Card title="Location">
                <div className="flex flex-col gap-3">
                  <p className="flex items-start gap-2 text-xs capitalize text-slate-700"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />{locationLine || "Nigeria"}</p>
                  <Link href={coords ? `/map?lat=${coords[1]}&lng=${coords[0]}&z=15` : "/map"}
                    className="flex w-fit items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-[11px] font-semibold text-white hover:bg-slate-800">
                    <MapIcon aria-hidden className="size-3.5" />See homes around here on the map
                  </Link>
                </div>
              </Card>

              {nearby.length > 0 && <Neighbourhood places={nearby} area={p.city || p.state || ""} />}
              <TrustCentre trust={trust ?? null} title={p.title} />
            </div>

            {/* Sidebar: price and actions */}
            <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
              <div id="book" className="flex scroll-mt-20 flex-col gap-4 rounded-3xl border bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-1">
                  <p className="flex items-baseline gap-1">
                    <span className="text-2xl font-semibold tracking-tight text-slate-900">{naira(p.price)}</span>
                    {per && <span className="text-xs text-slate-500">/ {per}</span>}
                  </p>
                  {!forSale && p.paymentFrequency === "yearly" && Number(p.price) > 0 && (
                    <p className="text-[11px] text-slate-500">About {naira(Number(p.price) / 12)} a month</p>
                  )}
                </div>
                <ul className="flex flex-col gap-2 text-[11px] text-slate-600">
                  {available && (
                    <li className="flex items-center gap-2"><CalendarDays aria-hidden className="size-3.5 text-primary" />
                      {isPast(available) ? "Available now" : `Available from ${nice(available)}`}</li>
                  )}
                  {p.inspectionFee != null && !forSale && !shortLet && (
                    <li className="flex items-center gap-2"><ShieldCheck aria-hidden className="size-3.5 text-primary" />
                      {Number(p.inspectionFee) > 0 ? <>Inspection fee {naira(p.inspectionFee)}, held until your visit is confirmed</> : "Free inspection"}</li>
                  )}
                  {p.isVerified && <li className="flex items-center gap-2"><BadgeCheck aria-hidden className="size-3.5 text-primary" />Verified listing</li>}
                </ul>

                {shortLet ? (
                  <Link href={`/stays/${p._id}`} className="flex h-11 items-center justify-center rounded-xl bg-primary text-xs font-semibold text-white hover:bg-primary/90">Check dates and book this stay</Link>
                ) : rented ? (
                  <p className="rounded-xl bg-slate-100 px-4 py-3 text-center text-[11px] text-slate-600">This home has been {forSale ? "sold" : "let"}. <Link href={listed.href} className="font-medium text-primary underline">See similar homes</Link></p>
                ) : (
                  <StartMessageAndBookInspection propertyId={p._id} agentEmail={agent?.email ?? ""} />
                )}
              </div>

              {moveIn && <MoveInCost data={moveIn} propertyId={p._id} />}

              {agent && (
                <div className="flex items-center gap-3 rounded-3xl border bg-white p-4">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-slate-100">
                    {agent.image
                      ? <CdnImg w={48} src={agent.image} alt="" className="size-full object-cover" />
                      : <span className="flex size-full items-center justify-center text-sm font-semibold text-slate-500">{String(agent.name ?? "?").charAt(0)}</span>}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[10px] uppercase tracking-wide text-slate-500">Listed by</span>
                    <span className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                      <span className="truncate">{agent.name}</span>{agent.verified && <BadgeCheck aria-label="Identity verified" className="size-4 shrink-0 text-primary" />}
                    </span>
                    {agent.rating ? <span className="flex items-center gap-1 text-[11px] text-slate-500"><Star aria-hidden className="size-3 fill-amber-400 text-amber-400" />{Number(agent.rating).toFixed(1)}</span> : null}
                  </span>
                  {agent._id && <Link href={`/agents/${agent._id}`} className="ml-auto shrink-0 text-[11px] font-medium text-primary underline underline-offset-2">Profile</Link>}
                </div>
              )}

              <div className="flex flex-col gap-2 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-[11px] text-amber-900">
                <p className="font-semibold">Stay safe</p>
                <ul className="flex list-disc flex-col gap-1 pl-4">
                  <li>Pay only through RentCreeb, never into a personal account.</li>
                  <li>Inspect the home before you pay rent.</li>
                  <li>Something wrong? <Link href="/contact" className="font-medium underline">Report it</Link>.</li>
                </ul>
              </div>

              <p className="px-1 text-[10px] text-slate-500">
                Listing ID {String(p._id).slice(0, 8)}{updated ? ` · Updated ${nice(updated)}` : ""}
              </p>
            </aside>
          </div>
        </div>

        {/* Phones: price and the main action stay in reach while scrolling */}
        {!rented && (
          <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
            <p className="flex min-w-0 items-baseline gap-1">
              <span className="truncate text-base font-semibold text-slate-900">{naira(p.price)}</span>
              {per && <span className="shrink-0 text-[11px] text-slate-500">/ {per}</span>}
            </p>
            <a href={shortLet ? `/stays/${p._id}` : "#book"} className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white">
              {shortLet ? "Book this stay" : forSale ? "Contact the seller" : "Book an inspection"}
            </a>
          </div>
        )}

        <div id="reviews">
          <PropertyReviews propertyId={p._id} propertySlug={p.slug} agentId={agent?._id ?? null} agent={agent} reviews={reviews} />
        </div>

        {similar.length > 0 && (
          <section className="w-full bg-slate-50 px-4 py-12 md:py-16">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
              <div className="flex items-end justify-between gap-3">
                <SectionTitle kicker="Keep looking" title="Similar homes" />
                <Link href={listed.href} className="text-[11px] font-medium text-primary underline underline-offset-2">See all</Link>
              </div>
              <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {similar.map((s) => <PropertyLayout key={s._id} property={s} />)}
              </div>
            </div>
          </section>
        )}
      </div>
    </BaseLayout>
  );
}

function Card({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border bg-white p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {aside && <span className="text-[11px] text-slate-500">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/** Long descriptions are folded after a few lines; <details> keeps it working without JavaScript. */
function ReadMore({ text }: { text: string }) {
  if (text.length < 420) return <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">{text}</p>;
  return (
    <details className="group">
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <p className="line-clamp-5 whitespace-pre-line text-xs leading-relaxed text-slate-600 group-open:hidden">{text}</p>
        <span className="mt-2 inline-block text-[11px] font-semibold text-primary underline underline-offset-2 group-open:hidden">Read more</span>
      </summary>
      <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">{text}</p>
    </details>
  );
}

export function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{kicker}</p>
      <h2 className="text-2xl font-semibold text-slate-900">{title}</h2>
    </div>
  );
}
