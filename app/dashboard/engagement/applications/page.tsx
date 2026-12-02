import { Metadata } from "next";
import Link from "next/link";
import { getMyApplications } from "@/actions/tenant";
import { AppPill } from "@/sections/tenant/Tenant";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My applications", description: "Rental applications and offers" };
const naira = (k: number) => `₦${Math.round(Number(k ?? 0) / 100).toLocaleString("en-NG")}`;

export default async function Page() {
  const r = await getMyApplications();
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  const list = r.data.applications;
  return (
    <div className="flex w-full flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">My applications</h1><p className="text-xs text-muted-foreground">Apply from any rental listing. Owners only see what you choose to share, and every document view is logged.</p></div>
      {!list.length && <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-xs text-muted-foreground">No applications yet. Open a rental listing and tap “Apply to rent”.</p>}
      <ul className="flex flex-col gap-2">
        {list.map((a: any) => (
          <li key={a.id}><Link href={`/dashboard/engagement/applications/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs hover:border-primary/40">
            <div><p className="font-semibold text-slate-800">{a.properties?.title ?? "Property"}</p><p className="text-muted-foreground">{[a.properties?.area, a.properties ? naira(a.properties.price_kobo) : null, a.move_in_date ? `Move in ${a.move_in_date}` : null].filter(Boolean).join(" · ")}</p></div>
            <AppPill status={a.status} />
          </Link></li>
        ))}
      </ul>
    </div>
  );
}
