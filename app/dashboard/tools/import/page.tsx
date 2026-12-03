import { Metadata } from "next";
import { getImportHome } from "@/actions/businessTools";
import { ImportView } from "@/sections/businessTools/BusinessTools";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Import from a spreadsheet", description: "Add properties, units, tenants, leads and more from Excel or CSV" };

export default async function Page() {
  const r = await getImportHome();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-slate-800">Import from a spreadsheet</h1>
      {r.success ? <ImportView data={r.data} /> : <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>}
    </div>
  );
}
