import { Metadata } from "next";
import { getCampaignHome } from "@/actions/businessTools";
import { CampaignsView } from "@/sections/businessTools/BusinessTools";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Campaigns", description: "Email and SMS to your tenants, leads, buyers and customers" };

export default async function Page() {
  const r = await getCampaignHome();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-slate-800">Email &amp; SMS campaigns</h1>
      {r.success ? <CampaignsView data={r.data} /> : <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>}
    </div>
  );
}
