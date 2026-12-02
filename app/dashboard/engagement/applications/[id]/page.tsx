import { Metadata } from "next";
import { getApplication } from "@/actions/tenant";
import { ApplicationView } from "@/sections/tenant/Tenant";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Application", description: "Rental application" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await getApplication(id);
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  return <ApplicationView data={r.data} />;
}
