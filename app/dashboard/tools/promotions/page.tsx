import { Metadata } from "next";
import dayjs from "dayjs";
import { getMyPromotions } from "@/actions/promotions";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My promotions", description: "Boosts, featured listings and campaigns" };
const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const STATUS: Record<string, [string, string]> = {
  active: ["Live", "bg-emerald-50 text-emerald-700"], pending: ["Awaiting payment", "bg-amber-50 text-amber-700"],
  expired: ["Ended", "bg-slate-100 text-slate-600"], cancelled: ["Stopped", "bg-red-50 text-red-700"],
};

/** My promotions (migration 047): live and past promotions and boost credits. Promote from My Properties or Hosting. */
export default async function Page({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const [{ paid }, r] = await Promise.all([searchParams, getMyPromotions()]);
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  const { promotions, credits, planCreditsLeft } = r.data;
  return (
    <div className="flex w-full flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">My promotions</h1>
        <p className="text-xs text-muted-foreground">Promote a live listing from My Properties or Hosting. Promoted items are always labelled “Sponsored”.</p></div>
      {paid && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Payment received. Your promotion goes live as soon as Paystack confirms it (usually seconds).</p>}
      <div className="rounded-2xl bg-primary/5 p-4 text-xs text-slate-700"><b className="text-base text-slate-800">{credits + planCreditsLeft}</b> boosts available
        {planCreditsLeft ? ` · ${planCreditsLeft} included in your plan this month` : ""} · {credits} bought</div>
      {!promotions.length && <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-xs text-muted-foreground">No promotions yet.</p>}
      <ul className="flex flex-col gap-2">
        {promotions.map((p) => {
          const [label, cls] = STATUS[p.status] ?? [p.status, "bg-slate-100 text-slate-600"];
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs">
              <div><p className="font-semibold text-slate-800">{p.promotion_products?.name ?? "Promotion"}</p>
                <p className="text-muted-foreground">{p.targetTitle ?? ""}{p.area ? ` · ${p.area}` : ""} · {p.starts_at ? `${dayjs(p.starts_at).format("D MMM")} → ${dayjs(p.ends_at).format("D MMM YYYY")}` : "starts when payment is confirmed"}</p></div>
              <div className="flex items-center gap-2"><span className="text-muted-foreground">{p.paid_with === "card" ? naira(p.price_kobo) : "boost credit"}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", cls)}>{label}</span></div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
