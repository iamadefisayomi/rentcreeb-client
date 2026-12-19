import { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, BedDouble, Bath, Home, MapPin, Search, ShieldCheck, Users } from "lucide-react";
import BaseLayout from "@/sections/layout";
import { searchCoTenancy } from "@/actions/cotenancy";
import CdnImg from "@/components/CdnImg";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  alternates: { canonical: "/co-tenancy" },
  title: "Co-Tenancy: share a home, split the rent",
  description: "Find verified people to share a home with: rooms in existing homes, landlord-managed rooms and groups renting together. Every co-tenant is identity-verified.",
};

const naira = (k: number) => `₦${Math.round(Number(k) / 100).toLocaleString("en-NG")}`;
const PER: Record<string, string> = { monthly: "/month", quarterly: "/quarter", yearly: "/year" };
const MODEL: Record<string, string> = { existing_tenant: "Room in a home", landlord_managed: "Landlord-managed rooms", joint_acquisition: "Find a home together" };
const STEPS = [
  ["Find a household", "Search by area, budget, room type and how people live."],
  ["Apply and view", "Introduce yourself, chat and view the place before anything is paid."],
  ["Sign together", "Everyone, including the landlord where needed, signs one agreement."],
  ["Pay your own share", "Each person pays their part with a receipt. The home counts as paid only when every share clears."],
];
type SP = Promise<Record<string, string | undefined>>;

/** Public Co-Tenancy discovery: the same listings as the app. Applying happens in the app, after identity checks. */
export default async function CoTenancyPage({ searchParams }: { searchParams: SP }) {
  const p = await searchParams;
  const maxNaira = Number(String(p.max ?? "").replace(/\D/g, ""));
  const res = await searchCoTenancy({ ...p, maxContributionKobo: maxNaira ? String(maxNaira * 100) : undefined });
  const listings = res.success ? res.data.listings : [];
  const page = Number(p.page ?? 1) || 1;
  const total = res.success ? res.data.total : 0;
  const qs = (extra: Record<string, string | undefined>) => {
    const s = new URLSearchParams(Object.entries({ ...p, ...extra }).filter(([, v]) => v) as [string, string][]).toString();
    return `/co-tenancy${s ? `?${s}` : ""}`;
  };
  return (
    <BaseLayout>
      <div className="flex w-full flex-col">
        <section className="bg-gradient-to-b from-primary/10 to-slate-50 px-3 pb-8 pt-10">
          <div className="mx-auto flex max-w-5xl flex-col gap-5">
            <div className="flex flex-col gap-1 text-center">
              <h1 className="text-2xl font-semibold text-slate-800 md:text-3xl">Share a home, split the rent</h1>
              <p className="text-xs text-muted-foreground">Rooms in existing homes, landlord-managed rooms, and groups looking to rent together. Every co-tenant is identity-verified.</p>
            </div>
            <form method="get" action="/co-tenancy" className="grid gap-2 rounded-2xl border bg-white p-3 shadow-sm md:grid-cols-[1.6fr_1fr_1fr_auto]">
              <label className="flex items-center gap-2 rounded-lg border px-3"><MapPin className="size-4 text-muted-foreground" />
                <input name="q" aria-label="Area, LGA or estate" defaultValue={p.q ?? ""} placeholder="Area, LGA or estate" className="h-10 w-full bg-transparent text-xs outline-none" /></label>
              <input name="max" aria-label="Maximum monthly contribution in naira" defaultValue={p.max ?? ""} inputMode="numeric" placeholder="Max contribution (₦)" className="h-10 rounded-lg border px-3 text-xs outline-none" />
              <select name="model" aria-label="Arrangement" defaultValue={p.model ?? ""} className="h-10 rounded-lg border bg-white px-3 text-xs outline-none">
                <option value="">All arrangements</option>
                {Object.entries(MODEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <button className="flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-xs font-medium text-white"><Search className="size-4" />Search</button>
            </form>
            <div className="flex flex-wrap justify-center gap-2 text-xs">
              {[["bathroom", "private", "Private bathroom"], ["furnished", "true", "Furnished"], ["replacement", "true", "Replacement rooms"], ["gender", "female", "Female households"], ["gender", "male", "Male households"]].map(([k, v, l]) => (
                <Link key={l} href={qs({ [k]: p[k] === v ? undefined : v, page: undefined })} className={`rounded-full border px-3 py-1 ${p[k] === v ? "border-primary bg-primary text-white" : "bg-white text-slate-700"}`}>{l}</Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-3 py-8">
          {!res.success ? <p className="rounded-xl border bg-amber-50 p-4 text-xs text-amber-800">{res.message}</p>
            : res.data.notReady ? <p className="rounded-xl border bg-slate-50 p-6 text-center text-xs text-muted-foreground">Co-Tenancy is coming soon.</p>
            : !listings.length ? <p className="rounded-xl border bg-slate-50 p-6 text-center text-xs text-muted-foreground">No shared homes match yet. Try another area, or list your room in the RentCreeb app.</p>
            : (<>
              <p className="mb-3 text-xs text-muted-foreground">{total} shared home{total === 1 ? "" : "s"}</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {listings.map((l: any) => {
                  const room = (l.rooms ?? []).find((r: any) => r.status === "available") ?? l.rooms?.[0];
                  return (
                    <Link key={l.id} href={`/co-tenancy/${l.id}`} className="group overflow-hidden rounded-2xl border bg-white transition hover:shadow-md">
                      <div className="relative aspect-[4/3] bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {l.photos?.[0] ? <CdnImg w={400} src={l.photos[0]} alt={l.title} className="size-full object-cover" /> : <div className="flex size-full items-center justify-center"><Home className="size-8 text-slate-300" /></div>}
                        <div className="absolute left-2 top-2 flex gap-1">
                          {l.is_replacement && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">Replacement</span>}
                          {l.availableRooms ? <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-primary">{l.availableRooms} available</span> : null}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 p-3">
                        <h2 className="line-clamp-1 text-sm font-semibold text-slate-800">{l.title}</h2>
                        <p className="line-clamp-1 text-xs text-muted-foreground">{[l.neighbourhood, l.lga, l.state].filter(Boolean).join(", ")} · {MODEL[l.model]}</p>
                        {l.fromKobo != null && <p className="text-sm font-semibold text-primary">{naira(l.fromKobo)}<span className="text-[11px] font-normal text-muted-foreground"> {PER[l.frequency] ?? ""} · estimated contribution</span></p>}
                        <div className="mt-1 flex flex-wrap gap-1 text-[11px] text-primary">
                          {room && <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5"><BedDouble className="size-3" />{room.arrangement === "private" ? "Private room" : "Shared room"}</span>}
                          {room && <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5"><Bath className="size-3" />{room.bathroom === "private" ? "Private bathroom" : "Shared bathroom"}</span>}
                          {l.compatibility != null && <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700"><Users className="size-3" />{l.compatibility}% match</span>}
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">{l.creator?.nin_verified ? <BadgeCheck className="size-3.5 text-emerald-600" /> : null}Listed by {l.creator?.nin_verified ? "verified " : ""}{l.model === "landlord_managed" ? "landlord" : l.model === "joint_acquisition" ? "group" : "tenant"}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-6 flex justify-center gap-2 text-xs">
                {page > 1 && <Link href={qs({ page: String(page - 1) })} className="rounded-lg border px-3 py-1.5">Previous</Link>}
                {page * 20 < total && <Link href={qs({ page: String(page + 1) })} className="rounded-lg border px-3 py-1.5">Next</Link>}
              </div>
            </>)}
        </section>

        <section className="bg-slate-50 px-3 py-10">
          <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-4">
            {STEPS.map(([t, b], i) => (
              <div key={t} className="rounded-2xl border bg-white p-4">
                <p className="text-xs font-semibold text-primary">Step {i + 1}</p>
                <h3 className="mt-1 text-sm font-semibold text-slate-800">{t}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{b}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-6 flex max-w-3xl items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            Tenants can only bring in a co-tenant with their landlord’s permission, which RentCreeb checks before a listing goes live. Never pay to “hold” a room before a viewing and a signed agreement.</p>
        </section>
      </div>
    </BaseLayout>
  );
}
