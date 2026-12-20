import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Bath, BedDouble, MapPin, ScrollText, ShieldCheck, Smartphone, Users } from "lucide-react";
import BaseLayout from "@/sections/layout";
import { getCoListing } from "@/actions/cotenancy";
import { APP_STORE_URL as ENV_IOS, PLAY_STORE_URL as ENV_ANDROID } from "@/constants";
import { getSiteConfig } from "@/lib/siteConfig";
import CdnImg from "@/components/CdnImg";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

const naira = (k: number) => `₦${Math.round(Number(k) / 100).toLocaleString("en-NG")}`;
const PER: Record<string, string> = { monthly: "/month", quarterly: "/quarter", yearly: "/year" };
const MODEL: Record<string, string> = { existing_tenant: "Room in a home", landlord_managed: "Landlord-managed rooms", joint_acquisition: "Find a home together" };
const STRUCTURE: Record<string, string> = { joint_tenancy: "Joint tenancy", approved_occupancy: "Approved additional occupancy", room_licence: "Room agreement with the landlord" };
const SMOKING: Record<string, string> = { no: "No smoking", outside_only: "Outside only", yes: "Smoking OK" };
const PETS: Record<string, string> = { none: "No pets", has_pets: "Has pets", ok_with_pets: "Pets OK", no_pets_please: "No pets please" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getCoListing((await params).id);
  if (!r.success) return { title: "Co-Tenancy" };
  const l = r.data.listing;
  return { title: `${l.title} · Co-Tenancy`, description: String(l.description ?? `${MODEL[l.model]} in ${[l.neighbourhood, l.state].filter(Boolean).join(", ")}`).slice(0, 160) };
}

/** A co-tenancy listing: rooms and line-by-line costs, the household, permission. Address and applying stay in the app. */
export default async function CoListingPage({ params }: Props) {
  const { id } = await params;
  const [r, site] = await Promise.all([getCoListing(id), getSiteConfig()]);
  // Store links from the admin Control centre, else the build-time env values.
  const APP_STORE_URL = site.iosUrl || ENV_IOS, PLAY_STORE_URL = site.androidUrl || ENV_ANDROID;
  if (!r.success) { if (r.code === "NOT_FOUND") notFound(); throw new Error(r.message); }
  const l = r.data.listing;
  const hh = l.household ?? {};
  const facts: [string, string | null][] = [["Smoking", SMOKING[hh.smoking] ?? null], ["Pets", PETS[hh.pets] ?? null], ["Visitors", hh.visitorPolicy ?? null], ["Cleaning", hh.cleaning ?? null], ["Kitchen", hh.kitchen ?? null],
    ["Move in from", l.move_in_from ?? null], ["Minimum stay", l.min_stay_months ? `${l.min_stay_months} months` : null], ["Household", l.gender_preference === "female" ? "Female household" : l.gender_preference === "male" ? "Male household" : null]];
  return (
    <BaseLayout>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-6">
        <div className="flex flex-col gap-1">
          <Link href="/co-tenancy" className="text-xs text-primary">← All shared homes</Link>
          <h1 className="text-2xl font-semibold text-slate-800">{l.title}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><MapPin className="size-3.5" />{[l.neighbourhood, l.lga, l.state].filter(Boolean).join(", ")}</span>
            <span>{MODEL[l.model]}</span>
            {l.is_replacement && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">Replacement opportunity</span>}
          </p>
        </div>

        {l.photos?.length ? (
          <div className="grid gap-2 overflow-hidden rounded-2xl md:grid-cols-4 md:grid-rows-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {l.photos.slice(0, 5).map((u: string, i: number) => <CdnImg w={900} priority={i === 0} key={u} src={u} alt={`${l.title} photo ${i + 1}`} className={i === 0 ? "aspect-[4/3] size-full object-cover md:col-span-2 md:row-span-2" : "hidden aspect-[4/3] size-full object-cover md:block"} />)}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-6">
            {l.description && <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">{l.description}</p>}

            {l.model === "joint_acquisition" ? (
              <section className="rounded-2xl border p-4">
                <h2 className="text-sm font-semibold text-slate-800">The plan</h2>
                <p className="mt-2 text-xs text-slate-700">Budget per person: {l.budget_min_kobo ? `${naira(l.budget_min_kobo)} – ` : "up to "}{naira(l.budget_max_kobo ?? 0)}{PER[l.frequency] ?? ""}</p>
                {l.areas?.length ? <p className="text-xs text-slate-700">Areas: {l.areas.join(", ")}</p> : null}
                <p className="mt-2 text-xs text-muted-foreground">Once the group has formed, you apply for a home together and sign a joint tenancy agreement.</p>
              </section>
            ) : (
              <section className="flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-slate-800">Rooms</h2>
                {(l.rooms ?? []).map((room: any) => {
                  const c = (l.costs ?? []).find((x: any) => x.roomId === room.id);
                  return (
                    <div key={room.id} className="rounded-2xl border p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-800">{room.name}</h3>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] ${room.status === "available" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{room.status === "available" ? "Available" : room.status === "reserved" ? "Reserved" : "Taken"}</span>
                      </div>
                      <p className="mt-1 text-base font-semibold text-primary">{naira(room.rent_kobo)}<span className="text-[11px] font-normal text-muted-foreground"> {PER[l.frequency] ?? ""}</span></p>
                      <div className="mt-2 flex flex-wrap gap-1 text-[11px] text-primary">
                        <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5"><BedDouble className="size-3" />{room.arrangement === "private" ? "Private room" : "Shared room"}</span>
                        <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5"><Bath className="size-3" />{room.bathroom === "private" ? "Private bathroom" : "Shared bathroom"}</span>
                        {room.furnished && <span className="rounded-full bg-primary/10 px-2 py-0.5">Furnished</span>}
                        {room.air_conditioning && <span className="rounded-full bg-primary/10 px-2 py-0.5">Air conditioning</span>}
                      </div>
                      {c && (
                        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs">
                          <p className="mb-1 text-muted-foreground">To move in, you’d pay</p>
                          {c.lines.map((x: any) => <p key={x.kind} className="flex justify-between"><span className="text-slate-600">{x.label}{x.refundable ? " (refundable)" : ""}</span><span>{naira(x.amountKobo)}</span></p>)}
                          <p className="mt-1 flex justify-between border-t pt-1 font-semibold"><span>Total</span><span>{naira(c.totalKobo)}</span></p>
                        </div>
                      )}
                    </div>
                  );
                })}
                {l.utilities_note && <p className="text-xs text-slate-700"><span className="font-medium">Utilities:</span> {l.utilities_note}</p>}
                {l.placementFeeLabel || l.placementFeeKobo ? <p className="text-xs text-muted-foreground">RentCreeb charges a {l.placementFeeLabel ?? naira(l.placementFeeKobo)} placement fee only if you move in. Browsing and applying are free.</p> : null}
              </section>
            )}

            <section className="rounded-2xl border p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Users className="size-4" />The household</h2>
              {(l.occupants ?? []).length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {l.occupants.map((o: any, i: number) => <li key={i} className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs">{o.firstName}{o.verified && <BadgeCheck className="size-3.5 text-emerald-600" />}</li>)}
                </ul>
              ) : <p className="mt-2 text-xs text-muted-foreground">Nobody lives here yet.</p>}
              <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                {facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-muted-foreground">{k}:</dt><dd className="text-slate-700">{v}</dd></div>)}
              </dl>
            </section>

            <section className="rounded-2xl border p-4 text-xs">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><ScrollText className="size-4" />Permission and agreement</h2>
              <p className="mt-2 text-slate-700">Agreement: {STRUCTURE[l.structure] ?? l.structure}</p>
              <p className="text-slate-700">Permission: {l.model === "joint_acquisition" ? "not needed yet" : l.permission_status === "approved" ? (l.model === "landlord_managed" ? "listed by the owner or their manager" : "approved by the landlord") : "being checked"}</p>
              {l.landlordApprovalRequired && <p className="text-muted-foreground">The landlord approves each new occupant before anything is signed.</p>}
            </section>
          </div>

          <aside className="flex h-fit flex-col gap-3 rounded-2xl border p-4 lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold text-slate-800">Interested?</h2>
            <p className="text-xs text-muted-foreground">Apply, chat and arrange a viewing in the RentCreeb app. You’ll verify your identity first, so everyone knows who they’re living with. The full address is shared once you’re accepted.</p>
            {APP_STORE_URL && <a href={APP_STORE_URL} className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-white"><Smartphone className="size-4" />Get the app for iPhone</a>}
            {PLAY_STORE_URL && <a href={PLAY_STORE_URL} className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium text-slate-700"><Smartphone className="size-4" />Get the app for Android</a>}
            <p className="flex items-start gap-2 text-[11px] text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />Never pay to hold a room before a viewing and a signed agreement on RentCreeb.</p>
          </aside>
        </div>
      </div>
    </BaseLayout>
  );
}
