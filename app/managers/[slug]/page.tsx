import type { Metadata } from "next";
import { notFound } from "next/navigation";
import dayjs from "dayjs";
import { BadgeCheck, Star } from "lucide-react";
import BaseLayout from "@/sections/layout";
import { getManagerProfile } from "@/actions/propertyOS";
import CdnImg from "@/components/CdnImg";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await getManagerProfile((await params).slug);
  return { title: d ? `${d.manager.name} | Property manager on RentCreeb` : "Property manager | RentCreeb", description: d?.manager?.bio?.slice(0, 160) };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const d = await getManagerProfile((await params).slug);
  if (!d) notFound();
  const m = d.manager;
  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-8 md:py-12">
          <section className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {m.avatarUrl ? <CdnImg w={64} priority src={m.avatarUrl} alt="" className="size-16 rounded-full object-cover" /> : <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">{m.name.slice(0, 1)}</span>}
              <div><h1 className="text-xl font-semibold text-slate-900">{m.name}</h1><p className="text-xs capitalize text-muted-foreground">{String(m.accountType).replace(/_/g, " ")} property manager{m.since ? ` · on RentCreeb since ${dayjs(m.since).format("YYYY")}` : ""}</p></div>
            </div>
            <div className="flex flex-wrap gap-1.5">{d.badges.map((b: string) => <span key={b} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700"><BadgeCheck className="size-3" />{b}</span>)}</div>
            {m.bio && <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">{m.bio}</p>}
            <div className="grid grid-cols-3 gap-2">
              {([["Properties managed", String(m.propertiesManaged)], ["Years of experience", m.yearsExperience == null ? "—" : String(m.yearsExperience)], ["Rating", m.reviews ? `${m.rating.toFixed(1)} (${m.reviews})` : "No reviews yet"]] as [string, string][]).map(([l, v]) => <div key={l} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-semibold text-slate-800">{v}</p><p className="text-[11px] text-muted-foreground">{l}</p></div>)}
            </div>
            {(m.areas ?? []).length > 0 && <p className="text-xs text-slate-700"><b>Areas:</b> {m.areas.join(", ")}</p>}
            {(m.services ?? []).length > 0 && <p className="text-xs text-slate-700"><b>Services:</b> {m.services.join(", ")}</p>}
            <p className="text-[10px] text-muted-foreground">“Properties managed” counts only properties whose owners authorised this manager on RentCreeb. Badges come from verification and real records, never from payment.</p>
          </section>
          {(d.reviews ?? []).length > 0 && <section className="flex flex-col gap-2 rounded-2xl border bg-white p-5"><h2 className="text-sm font-semibold text-slate-800">Reviews</h2>
            {d.reviews.map((r: any, i: number) => <div key={i} className="border-b py-2 text-xs last:border-0"><span className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= r.rating ? "size-3 fill-amber-400 text-amber-400" : "size-3 text-slate-300"} />)}</span>{r.comment && <p className="text-slate-700">{r.comment}</p>}</div>)}</section>}
        </div>
      </div>
    </BaseLayout>
  );
}
