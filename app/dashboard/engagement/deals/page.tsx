import { Metadata } from "next";
import Link from "next/link";
import { getOffersAndDeals } from "@/actions/deals";
import { DealPill } from "@/sections/deals/Deals";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Offers and deals", description: "Offers on your properties, deals and agent commissions" };
const naira = (k: number) => `₦${Math.round(Number(k ?? 0) / 100).toLocaleString("en-NG")}`;

export default async function Page() {
  const r = await getOffersAndDeals();
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  const { offers, deals } = r.data;
  return (
    <div className="flex w-full flex-col gap-5">
      <div><h1 className="text-sm font-semibold text-slate-800">Offers and deals</h1><p className="text-xs text-muted-foreground">Offers agents make on your properties, and deals you are part of. Agents manage theirs in the RentCreeb app.</p></div>
      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold text-slate-800">Offers</h2>
        {!offers.length && <p className="rounded-2xl border border-dashed bg-white p-6 text-center text-xs text-muted-foreground">No offers.</p>}
        {offers.map((o: any) => (
          <Link key={o.id} href={`/dashboard/engagement/deals/offer/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs hover:border-primary/40">
            <div><p className="font-semibold text-slate-800">{o.properties?.title ?? "Property"}</p><p className="text-muted-foreground">{naira(o.amount_kobo)} · {String(o.kind).replace(/_/g, " ")} · you are the {o.role}</p></div>
            <span className={o.status === "submitted" && o.role === "owner" ? "rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700" : "rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600"}>{o.status === "submitted" && o.role === "owner" ? "Needs your answer" : o.status}</span>
          </Link>
        ))}
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold text-slate-800">Deals</h2>
        {!deals.length && <p className="rounded-2xl border border-dashed bg-white p-6 text-center text-xs text-muted-foreground">No deals yet.</p>}
        {deals.map((d: any) => (
          <Link key={d.id} href={`/dashboard/engagement/deals/${d.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs hover:border-primary/40">
            <div><p className="font-semibold text-slate-800">{d.properties?.title ?? "Deal"}</p><p className="text-muted-foreground">{naira(d.agreed_amount_kobo)} · you are the {d.role}{d.commission ? ` · commission ${naira(d.commission.total_kobo)} (${d.commission.status})` : ""}</p></div>
            <DealPill status={d.status} />
          </Link>
        ))}
      </section>
    </div>
  );
}
