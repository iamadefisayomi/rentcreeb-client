import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, MapPin } from "lucide-react";
import BaseLayout from "@/sections/layout";
import { getPublicProject, getPublicUnits } from "@/actions/propertyOS";
import { getMyProfile } from "@/lib/backend";
import { UnitGrid } from "@/sections/propertyOS/PropertyOS";
import CdnImg from "@/components/CdnImg";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = await getPublicProject((await params).id);
  return { title: d ? `${d.project.name} | New development on RentCreeb` : "Development | RentCreeb", description: d?.project?.tagline ?? d?.project?.description?.slice(0, 160) };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [d, units, me] = await Promise.all([getPublicProject(id), getPublicUnits(id), getMyProfile().catch(() => null)]);
  if (!d) notFound();
  const p = d.project;
  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <div className="mx-auto flex w-full max-w-8xl flex-col gap-5 px-4 py-8 md:py-12">
          <section className="grid gap-5 rounded-2xl border bg-white p-5 md:grid-cols-[minmax(0,1fr)_320px] md:p-6">
            <div className="flex flex-col gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.images?.[0] ? <CdnImg w={1000} priority src={p.images[0]} alt="" className="h-56 w-full rounded-xl object-cover md:h-72" /> : null}
              <h1 className="text-xl font-semibold text-slate-900">{p.name}</h1>
              {p.tagline && <p className="text-xs text-slate-700">{p.tagline}</p>}
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin className="size-3.5" />{[p.address, p.area, p.city].filter(Boolean).join(", ")}</p>
              {p.description && <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">{p.description}</p>}
              {(p.amenities ?? []).length > 0 && <div className="flex flex-wrap gap-1.5">{p.amenities.map((a: string) => <span key={a} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-600">{a}</span>)}</div>}
            </div>
            <aside className="flex flex-col gap-3 self-start">
              <div className="rounded-xl bg-slate-50 p-3 text-xs">
                <p className="mb-1 font-semibold text-slate-800">{d.developer?.name ?? "Developer"}</p>
                {d.developer?.identityVerified && <p className="flex items-center gap-1 text-emerald-700"><BadgeCheck className="size-3.5" />Representative identity verified</p>}
                {d.developer?.businessVerified && <p className="flex items-center gap-1 text-emerald-700"><BadgeCheck className="size-3.5" />Business verified</p>}
                <p className="mt-2 text-slate-700">{p.verificationLabel}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-800">Construction {p.progress_pct}%</p>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-primary" style={{ width: `${p.progress_pct}%` }} /></div>
                {p.completion_date && <p className="mt-1 text-muted-foreground">Expected completion {p.completion_date}</p>}
                {p.payment_plan && <p className="mt-1 text-muted-foreground">Payment plan: {p.payment_plan}</p>}
              </div>
              <p className="text-[10px] text-muted-foreground">{d.note}</p>
            </aside>
          </section>
          {units && <UnitGrid data={units} signedIn={!!me} />}
          {(d.milestones ?? []).length > 0 && (
            <section className="rounded-2xl border bg-white p-4">
              <h2 className="mb-2 text-sm font-semibold text-slate-800">Construction milestones</h2>
              {d.milestones.map((m: any, i: number) => (
                <div key={i} className="border-b py-2 text-xs last:border-0">
                  <div className="flex justify-between"><span className="font-medium text-slate-800">{m.title}</span><span>{m.pct}%</span></div>
                  <p className="text-[10px] text-muted-foreground">{[m.status.replace(/_/g, " "), m.revised_on ? `new date ${m.revised_on}` : m.planned_on ? `planned ${m.planned_on}` : null, m.independently_verified ? "independently verified" : "reported by the developer"].filter(Boolean).join(" · ")}</p>
                </div>
              ))}
            </section>
          )}
          {(d.documents ?? []).length > 0 && (
            <section className="rounded-2xl border bg-white p-4">
              <h2 className="mb-2 text-sm font-semibold text-slate-800">Documents</h2>
              <p className="mb-2 text-[10px] text-muted-foreground">“Uploaded” means the developer provided it; “Reviewed” means RentCreeb checked it for completeness; “Authority approved” means an approval from the relevant authority was seen. None of these is a legal guarantee of title.</p>
              {d.documents.map((x: any) => <div key={x.id} className="flex justify-between border-b py-1.5 text-xs last:border-0"><span className="text-slate-800">{x.title}</span><span className="text-muted-foreground">{String(x.status).replace(/_/g, " ")}</span></div>)}
            </section>
          )}
        </div>
      </div>
    </BaseLayout>
  );
}
