import { Metadata } from "next";
import { getAccounting } from "@/actions/businessTools";
import { AccountingView } from "@/sections/businessTools/BusinessTools";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Accounting", description: "Profit and loss, journal and exports for QuickBooks, Xero and Sage" };
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const from = day(q.from) ?? `${new Date().getFullYear()}-01-01`; const to = day(q.to) ?? new Date().toISOString().slice(0, 10);
  const r = await getAccounting(from, to);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-slate-800">Accounting</h1>
      {q.connected === "1" && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Connected. Choose a month and send it.</p>}
      {q.connected === "0" && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">The connection didn’t complete. Try again.</p>}
      {r.success ? <AccountingView data={r.data} from={from} to={to} /> : <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>}
    </div>
  );
}
