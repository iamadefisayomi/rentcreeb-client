import { Metadata } from "next";
import { getDeal } from "@/actions/deals";
import { getMyProfile } from "@/lib/backend";
import { DealView } from "@/sections/deals/Deals";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Deal", description: "Progress, commission and documents" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const [{ id }, { paid }] = await Promise.all([params, searchParams]);
  const [r, me] = await Promise.all([getDeal(id), getMyProfile().catch(() => null)]);
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  return <DealView data={r.data} me={(me as any)?.id ?? ""} paid={!!paid} />;
}
