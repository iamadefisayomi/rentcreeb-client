import { Metadata } from "next";
import { getPurchase } from "@/actions/propertyOS";
import { PurchaseView } from "@/sections/propertyOS/PropertyOS";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Purchase", description: "Agreement, payment plan and handover" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const [{ id }, { paid }] = await Promise.all([params, searchParams]);
  const r = await getPurchase(id);
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  if (r.data.role !== "buyer") return <p className="rounded-2xl border bg-white p-4 text-xs text-muted-foreground">Developers manage sales in the RentCreeb app (Sales tab).</p>;
  return <PurchaseView data={r.data} paid={!!paid} />;
}
