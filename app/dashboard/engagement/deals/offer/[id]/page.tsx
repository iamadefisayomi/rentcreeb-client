import { Metadata } from "next";
import { getOffer } from "@/actions/deals";
import { OfferView } from "@/sections/deals/Deals";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Offer", description: "Accept, decline or counter an offer" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await getOffer(id);
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  return <OfferView data={r.data} />;
}
