import { Metadata } from "next";
import { getOwnerPortal } from "@/actions/propertyOS";
import { OwnerPortal } from "@/sections/propertyOS/PropertyOS";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Owner portal", description: "Managers, approvals and statements for your properties" };

export default async function Page() {
  const r = await getOwnerPortal();
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  return <OwnerPortal data={r.data} />;
}
