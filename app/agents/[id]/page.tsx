import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import dayjs from "dayjs";
import { ArrowLeft, BadgeCheck, Briefcase, Building2, Clock, IdCard, MapPin, Star } from "lucide-react";
import BaseLayout from "@/sections/layout";
import PropertyLayout from "@/sections/property/propertyLayout";
import { getAgentProfile } from "@/actions/agents";
import { TrustBadges } from "@/sections/trust/TrustCentre";
import { getUserTrust } from "@/actions/trust";
import QRCode from "qrcode";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";
import CdnImg from "@/components/CdnImg";
import ContactAgent from "@/sections/agents/ContactAgent";

const load = cache((id: string) => getAgentProfile(id));
const ROLE_LABEL: Record<string, string> = { agent: "Agent", estate_manager: "Estate manager", landlord: "Landlord" };
const SPEC: Record<string, string> = { residential_rentals: "Residential rentals", residential_sales: "Residential sales", commercial_leasing: "Commercial leasing", commercial_sales: "Commercial sales",
  land_sales: "Land sales", shortlet_brokerage: "Short-let brokerage", property_investment: "Property investment", off_plan_sales: "Off-plan sales", estate_sales: "Estate sales", relocation: "Relocation",
  consultancy: "Consultancy", management_referrals: "Management referrals" };
const RATED: Record<string, string> = { professionalism: "Professionalism", communication: "Communication", accuracy: "Property accuracy", punctuality: "Punctuality", transparency: "Fee transparency", knowledge: "Knowledge" };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const res = await load((await params).id);
  if (!res.success) return { title: "Agent | RentCreeb" };
  const a = res.data.agent;
  return { title: `${a.name}${a.agency ? `, ${a.agency}` : ""} | RentCreeb`, description: a.bio?.slice(0, 160) || `${ROLE_LABEL[a.role]} on RentCreeb${a.location ? ` in ${a.location}` : ""}.` };
}

export default async function AgentPage({ params }: { params: Promise<{ id: string }> }) {
  const res = await load((await params).id);
  if (!res.success) { if (res.notFound) notFound(); return <BaseLayout><p className="mx-auto my-20 max-w-md rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{res.message}</p></BaseLayout>; }
  const { agent: a, listings, reviews, summary, pro } = res.data;
  const shareUrl = `${NEXT_PUBLIC_BASE_URL}/agents/${pro?.agent?.slug ?? a.id}`;
  const qrSvg = pro ? await QRCode.toString(shareUrl, { type: "svg", margin: 1, color: { dark: "#242549", light: "#ffffff" } }) : null;
  const rated = Object.entries(pro?.ratingDetail ?? {}).filter(([, v]) => v != null) as [string, number][];

  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <div className="mx-auto flex w-full max-w-8xl flex-col gap-5 px-4 py-8 md:py-12">
          <Link href="/agents" className="flex w-fit items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-slate-800"><ArrowLeft className="size-3.5" /> All agents</Link>

          <section className="grid gap-5 rounded-2xl border bg-white p-5 md:grid-cols-[minmax(0,1fr)_300px] md:p-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                {a.avatar ? <CdnImg w={80} priority src={a.avatar} alt="" className="size-20 rounded-full object-cover" /> : <span className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold uppercase text-primary">{a.name.slice(0, 2)}</span>}
                <div className="min-w-0">
                  <h1 className="flex items-center gap-1.5 text-xl font-semibold text-slate-900">{a.name}{a.verified && <BadgeCheck className="size-5 text-primary" aria-label="Verified" />}</h1>
                  <p className="text-xs text-muted-foreground">{[a.agency, ROLE_LABEL[a.role]].filter(Boolean).join(" · ")}</p>
                  {a.verified && <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700"><BadgeCheck className="size-3" /> Identity verified</p>}
                </div>
              </div>
              {pro && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {pro.agent.level && pro.agent.level !== "none" && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">{pro.agent.levelLabel}</span>}
                  {pro.badges.map((b) => <span key={b.key} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700"><BadgeCheck className="size-3" />{b.label}</span>)}
                  {pro.agent.title && <span className="text-[11px] text-slate-600">{pro.agent.title}</span>}
                </div>
              )}
              <TrustBadges levels={(await getUserTrust(a.id))?.levels} />
              {a.bio && <p className="text-xs leading-relaxed text-slate-700">{a.bio}</p>}
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
                {a.location && <span className="flex items-center gap-1"><MapPin className="size-3.5" />{a.location}</span>}
                {a.experience && <span className="flex items-center gap-1"><Briefcase className="size-3.5" />{a.experience} experience</span>}
                {a.license && <span className="flex items-center gap-1"><IdCard className="size-3.5" />Licence {a.license}</span>}
                {a.responseTime && <span className="flex items-center gap-1"><Clock className="size-3.5" />Replies {a.responseTime}</span>}
              </div>
              {a.specializations.length > 0 && <div className="flex flex-wrap gap-1.5">{a.specializations.map((s) => <span key={s} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-600">{s}</span>)}</div>}
            </div>
            <div className="flex flex-col gap-3 self-start">
            <ContactAgent agentId={a.id} name={a.name} />
            <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
              {[
                [Star, summary && summary.count ? summary.average.toFixed(1) : "—", summary && summary.count ? `${summary.count} review${summary.count === 1 ? "" : "s"}` : "No reviews yet"],
                [Building2, String(a.listingsCount), "Live listings"],
                [Clock, dayjs(a.since).format("YYYY"), "On RentCreeb since"],
              ].map(([Icon, v, l]) => {
                const I = Icon as typeof Star;
                return <div key={l as string} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><I className="size-4 text-primary" /><span><span className="block text-sm font-semibold text-slate-800">{v as string}</span><span className="text-[10px] text-muted-foreground">{l as string}</span></span></div>;
              })}
            </div>
            </div>
          </section>

          {pro && (
            <section className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_220px]">
              <div className="rounded-2xl border bg-white p-4">
                <h2 className="mb-2 text-xs font-semibold text-slate-800">Specialisations</h2>
                {pro.specializations.length ? pro.specializations.map((s: any) => (
                  <div key={s.code} className="border-b py-2 last:border-0"><p className="text-xs font-medium text-slate-800">{SPEC[s.code] ?? s.code}</p>
                    {(s.areas ?? []).length > 0 && <p className="text-[11px] text-muted-foreground">{s.areas.join(", ")}</p>}{s.description && <p className="text-[11px] text-slate-600">{s.description}</p>}</div>
                )) : <p className="text-[11px] text-muted-foreground">Not listed yet.</p>}
              </div>
              <div className="rounded-2xl border bg-white p-4">
                <h2 className="mb-2 text-xs font-semibold text-slate-800">Track record</h2>
                {([["Completed deals", pro.agent.completedDeals], ["Active listings", pro.agent.activeListings], ["Inspection attendance", pro.agent.attendanceRate != null ? `${pro.agent.attendanceRate}%` : null],
                  ["Experience", pro.agent.yearsExperience != null ? `${pro.agent.yearsExperience} years` : null], ["Areas", (pro.agent.areas ?? []).join(", ") || null], ["Agency", pro.agent.agency?.name ?? null]] as [string, any][])
                  .filter(([, v]) => v != null && v !== "").map(([k, v]) => <p key={k} className="flex justify-between py-0.5 text-[11px]"><span className="text-muted-foreground">{k}</span><span className="text-slate-800">{v}</span></p>)}
                {rated.length > 0 && <><h3 className="mb-1 mt-3 text-[11px] font-semibold text-slate-800">Rated on</h3>{rated.map(([k, v]) => <p key={k} className="flex justify-between py-0.5 text-[11px]"><span className="text-muted-foreground">{RATED[k] ?? k}</span><span className="text-slate-800">{Number(v).toFixed(1)} ★</span></p>)}</>}
                {pro.verifiedCredentials.length > 0 && <><h3 className="mb-1 mt-3 text-[11px] font-semibold text-slate-800">Verified credentials</h3>{pro.verifiedCredentials.map((c: any) => <p key={c.title} className="text-[11px] text-slate-700">✓ {c.title}{c.issuer ? ` · ${c.issuer}` : ""}</p>)}</>}
              </div>
              {qrSvg && (
                <div className="flex flex-col items-center gap-2 rounded-2xl border bg-white p-4 text-center">
                  <div className="size-36" dangerouslySetInnerHTML={{ __html: qrSvg }} />
                  <p className="break-all text-[10px] text-muted-foreground">{shareUrl}</p>
                </div>
              )}
            </section>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-slate-800">Listings</h2>
            {listings.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{listings.map((p: any) => <PropertyLayout key={p._id} property={p} />)}</div>
            ) : <p className="rounded-2xl border bg-white p-6 text-center text-xs text-muted-foreground">No live listings right now.</p>}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-slate-800">Reviews</h2>
            {reviews.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {reviews.map((r: any) => (
                  <article key={r.id} className="flex flex-col gap-2 rounded-2xl border bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">{r.name}</span>
                      <span className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= r.rating ? "size-3 fill-amber-400 text-amber-400" : "size-3 text-slate-300"} />)}</span>
                    </div>
                    {r.comment && <p className="text-[11px] leading-relaxed text-slate-700">{r.comment}</p>}
                    {r.reply && <p className="rounded-lg bg-primary/5 p-2 text-[11px] text-slate-700"><b className="text-primary">Reply:</b> {r.reply}</p>}
                    <p className="text-[10px] text-muted-foreground">{dayjs(r.date).format("D MMM YYYY")}</p>
                  </article>
                ))}
              </div>
            ) : <p className="rounded-2xl border bg-white p-6 text-center text-xs text-muted-foreground">No reviews yet. Tenants can review agents after a completed inspection.</p>}
          </section>
        </div>
      </div>
    </BaseLayout>
  );
}
