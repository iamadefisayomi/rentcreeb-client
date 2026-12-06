import { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Bath, BedDouble, Clock, KeyRound, MapPin, ScrollText, ShieldCheck, Star, Users } from "lucide-react";
import BaseLayout from "@/sections/layout";
import { getShortlet } from "@/actions/shortlets";
import BookingPanel from "@/sections/shortlets/BookingPanel";
import { AMENITY_GROUPS, CHECKIN_METHODS } from "@/lib/shortlet";
import TrustCentre from "@/sections/trust/TrustCentre";
import { getListingTrust } from "@/actions/trust";
import CdnImg from "@/components/CdnImg";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getShortlet((await params).id);
  if (!r.success) return { title: "Shortlet | RentCreeb" };
  const s = r.data.shortlet;
  return { title: `${s.title} · ₦${Math.round(s.nightlyKobo / 100).toLocaleString("en-NG")}/night | RentCreeb`, description: String(s.description ?? "").slice(0, 160) };
}

/** A shortlet: photos, details, amenities, rules, host, reviews and the booking panel (dates → full price → book). */
export default async function StayPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const r = await getShortlet(id);
  if (!r.success) { if (r.code === "NOT_FOUND") notFound(); throw new Error(r.message); } // a waking backend → retry screen, not a 404
  const trust = await getListingTrust(r.data.shortlet.id);
  const { shortlet: s, settings: st, policy, host, reviews, bookable } = r.data;
  const photos = (s.media ?? []).filter((m: any) => m.media_type !== "video").map((m: any) => m.url);
  const have = new Set<string>(st.amenities ?? []);
  return (
    <BaseLayout>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-slate-800">{s.title}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><MapPin className="size-3.5" />{[s.area, s.city, s.state].filter(Boolean).join(", ")}</span>
            {s.rating && <span className="flex items-center gap-1"><Star className="size-3.5 fill-amber-400 text-amber-400" />{s.rating.average} · {s.rating.count} review{s.rating.count === 1 ? "" : "s"}</span>}
            {s.isVerified && <span className="flex items-center gap-1 text-emerald-700"><BadgeCheck className="size-3.5" />Verified listing</span>}
          </p>
        </div>

        {/* Photos */}
        <div className="grid gap-2 overflow-hidden rounded-2xl md:grid-cols-4 md:grid-rows-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photos.slice(0, 5).map((u: string, i: number) => <CdnImg w={900} priority={i === 0} key={u} src={u} alt={`${s.title} photo ${i + 1}`} className={i === 0 ? "aspect-[4/3] size-full object-cover md:col-span-2 md:row-span-2" : "hidden aspect-[4/3] size-full object-cover md:block"} />)}
          {!photos.length && <div className="aspect-[4/3] bg-slate-100 md:col-span-4" />}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-6">
            <section className="flex flex-wrap gap-4 rounded-2xl border bg-white p-5 text-xs text-slate-700">
              <span className="flex items-center gap-1.5"><Users className="size-4 text-primary" />Sleeps {st.max_guests}</span>
              <span className="flex items-center gap-1.5"><BedDouble className="size-4 text-primary" />{s.bedrooms} bedroom{s.bedrooms === 1 ? "" : "s"} · {st.beds} bed{st.beds === 1 ? "" : "s"}</span>
              <span className="flex items-center gap-1.5"><Bath className="size-4 text-primary" />{s.bathrooms} bathroom{s.bathrooms === 1 ? "" : "s"}</span>
              <span className="flex items-center gap-1.5"><Clock className="size-4 text-primary" />Check-in {st.check_in_time} · Check-out {st.check_out_time}</span>
              <span className="flex items-center gap-1.5"><KeyRound className="size-4 text-primary" />{CHECKIN_METHODS[st.checkin_method] ?? "Check-in with the host"}</span>
            </section>

            {s.description && <section className="rounded-2xl border bg-white p-5"><h2 className="mb-2 text-sm font-semibold text-slate-800">About this place</h2><p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">{s.description}</p></section>}

            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-800">What this place offers</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {AMENITY_GROUPS.map(([group, items]) => {
                  const on = items.filter((a) => have.has(a));
                  return on.length ? <div key={group}><p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{group}</p><ul className="flex flex-col gap-1">{on.map((a) => <li key={a} className="text-xs text-slate-700">✓ {a}</li>)}</ul></div> : null;
                })}
              </div>
              {!have.size && <p className="text-xs text-muted-foreground">The host has not listed amenities yet.</p>}
            </section>

            {st.house_rules && <section className="rounded-2xl border bg-white p-5"><h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"><ScrollText className="size-4 text-primary" />House rules</h2><p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">{st.house_rules}</p></section>}

            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck className="size-4 text-primary" />Cancellation: {policy.name}</h2>
              <p className="text-xs leading-relaxed text-slate-600">{policy.summary} Cleaning fee and deposit are refunded for any cancellation before check-in. If the host cancels, you get everything back.</p>
            </section>

            <TrustCentre trust={trust} title={s.title} />

            {host && (
              <section className="flex items-center gap-3 rounded-2xl border bg-white p-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {host.avatarUrl ? <CdnImg w={48} src={host.avatarUrl} alt="" className="size-12 rounded-full object-cover" /> : <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{host.name?.[0] ?? "H"}</span>}
                <div><p className="flex items-center gap-1 text-sm font-semibold text-slate-800">Hosted by {host.name}{host.verified && <BadgeCheck className="size-4 text-primary" />}</p>
                  <p className="text-[11px] text-muted-foreground">On RentCreeb since {new Date(host.since).getFullYear()}. You can message the host once your booking is confirmed.</p></div>
              </section>
            )}

            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-800">Guest reviews</h2>
              {reviews.length ? (
                <ul className="flex flex-col gap-4">
                  {reviews.map((rv: any, i: number) => (
                    <li key={i} className="border-b pb-3 last:border-0 last:pb-0">
                      <p className="text-xs font-medium text-slate-800">{rv.guest?.first_name ?? "Guest"} <span className="text-amber-500">{"★".repeat(rv.rating)}</span> <span className="text-[11px] font-normal text-muted-foreground">{new Date(rv.created_at).toLocaleDateString("en-NG", { month: "short", year: "numeric" })}</span></p>
                      {rv.comment && <p className="mt-1 text-xs text-slate-600">{rv.comment}</p>}
                      {rv.host_reply && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600"><b>Host reply:</b> {rv.host_reply}</p>}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-muted-foreground">No reviews yet. Only guests who completed a stay can review.</p>}
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <BookingPanel propertyId={s.id} nightlyKobo={s.nightlyKobo} maxGuests={st.max_guests} minNights={st.min_nights} instant={st.booking_mode === "instant"} bookable={bookable}
              initial={{ checkIn: sp.checkIn ?? "", checkOut: sp.checkOut ?? "", guests: Number(sp.guests ?? 2) || 2 }} />
          </aside>
        </div>
      </div>
    </BaseLayout>
  );
}
