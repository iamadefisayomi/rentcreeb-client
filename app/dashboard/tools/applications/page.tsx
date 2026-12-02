import { Metadata } from "next";
import Link from "next/link";
import { getReceivedApplications } from "@/actions/tenant";
import { AppPill } from "@/sections/tenant/Tenant";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rental applications", description: "Applicants for your listings" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const r = await getReceivedApplications(status);
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  const list = r.data.applications.filter((a: any) => status || ["submitted", "under_review", "info_requested", "approved"].includes(a.status));
  const tabs: [string | undefined, string][] = [[undefined, "Open"], ["offer_accepted", "Accepted"], ["rejected", "Declined"], ["withdrawn", "Withdrawn"]];
  return (
    <div className="flex w-full flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">Rental applications</h1><p className="text-xs text-muted-foreground">Review applicants, ask for what you need and make an offer. The decision is yours; give a reason when you decline.</p></div>
      <div className="flex gap-1.5">{tabs.map(([k, l]) => <Link key={l} href={k ? `/dashboard/tools/applications?status=${k}` : "/dashboard/tools/applications"} className={`rounded-full border px-3 py-1 text-[11px] ${status === k ? "border-primary bg-primary/10 text-primary" : "text-slate-600"}`}>{l}</Link>)}</div>
      {!list.length && <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-xs text-muted-foreground">No applications here.</p>}
      <ul className="flex flex-col gap-2">
        {list.map((a: any) => (
          <li key={a.id}><Link href={`/dashboard/engagement/applications/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs hover:border-primary/40">
            <div><p className="font-semibold text-slate-800">{a.snapshot?.name ?? [a.tenant?.first_name, a.tenant?.last_name].filter(Boolean).join(" ")}{a.tenant?.nin_verified ? <span className="ml-1 text-emerald-700">· ID verified</span> : null}</p>
              <p className="text-muted-foreground">{[a.properties?.title, a.move_in_date ? `Move in ${a.move_in_date}` : null, a.household_size ? `${a.household_size} people` : null].filter(Boolean).join(" · ")}</p></div>
            <AppPill status={a.status} />
          </Link></li>
        ))}
      </ul>
    </div>
  );
}
