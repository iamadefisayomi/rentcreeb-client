import { Metadata } from "next";
import { getMyPromotions } from "@/actions/promotions";
import MyPromotions from "@/sections/promotions/MyPromotions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My promotions", description: "Boosts, featured listings and campaigns" };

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
        {planCreditsLeft ? ` · ${planCreditsLeft} included in your plan this month` : ""} · {credits} bought or earned · <a href="/dashboard/engagement/refer" className="font-medium text-primary">Earn free boosts</a></div>
      <MyPromotions promotions={promotions} />
    </div>
  );
}
