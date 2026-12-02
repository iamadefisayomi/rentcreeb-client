import { Metadata } from "next";
import Link from "next/link";
import { getPurchases } from "@/actions/propertyOS";
import { ReservationActions } from "@/sections/propertyOS/PropertyOS";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My purchases", description: "Units and plots you’ve reserved or bought" };
const naira = (k: number) => `₦${Math.round(Number(k ?? 0) / 100).toLocaleString("en-NG")}`;

export default async function Page({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { paid } = await searchParams;
  const r = await getPurchases();
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  const { purchases, reservations } = r.data;
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">My purchases</h1><p className="text-xs text-muted-foreground">Reservations, payment plans, construction progress and handover for properties you’re buying.</p></div>
      {paid && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Payment received. It shows here once Paystack confirms it.</p>}
      {reservations.map((x: any) => (
        <div key={x.id} className="flex flex-col gap-2 rounded-xl border bg-white p-3 text-xs">
          <div className="flex justify-between"><span className="font-semibold text-slate-800">{x.dev_units?.unit_no} · {x.dev_projects?.name}</span><span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] text-amber-700">{String(x.status).replace(/_/g, " ")}</span></div>
          <p className="text-muted-foreground">Expires {new Date(x.expires_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}{x.dev_projects?.refund_policy ? ` · Refund policy: ${x.dev_projects.refund_policy}` : ""}</p>
          <ReservationActions r={x} />
        </div>
      ))}
      {!purchases.length && !reservations.length && <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-xs text-muted-foreground">Nothing yet. Reserve a unit from a development’s page.</p>}
      {purchases.map((p: any) => (
        <Link key={p.id} href={`/dashboard/engagement/purchases/${p.id}`} className="flex flex-col gap-1 rounded-xl border bg-white p-3 text-xs hover:border-primary/40">
          <div className="flex justify-between"><span className="font-semibold text-slate-800">{p.dev_units?.unit_no} · {p.dev_projects?.name}</span><span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">{String(p.status).replace(/_/g, " ")}</span></div>
          <span className="text-muted-foreground">Paid {naira(p.balance.paidKobo)} of {naira(p.contract_value_kobo)}{p.balance.overdueKobo ? ` · overdue ${naira(p.balance.overdueKobo)}` : ""} · construction {p.dev_projects?.progress_pct ?? 0}% (developer-reported)</span>
        </Link>
      ))}
    </div>
  );
}
