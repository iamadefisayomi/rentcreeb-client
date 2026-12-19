import { Metadata } from "next";
import Link from "next/link";
import BaseLayout from "@/sections/layout";
import { compareProperties } from "@/actions/tenant";
import { ClearCompare, CompareFromStorage } from "@/sections/tenant/Tenant";
import CdnImg from "@/components/CdnImg";
import { propertyPath } from "@/lib/listingUrl";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: true }, title: "Compare properties", description: "Compare up to four rentals side by side, including the full cost to move in." };
const naira = (k: number | null | undefined) => (k == null ? "Not stated" : `₦${Math.round(Number(k) / 100).toLocaleString("en-NG")}`);

export default async function Page({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  const list = (ids ?? "").split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 4);
  const ps = list.length ? await compareProperties(list) : [];
  const fee = (p: any, key: string) => naira(p.moveIn.lines.find((l: any) => l.key === key)?.amountKobo);
  const rows: [string, (p: any) => string][] = [["Total to move in", (p) => naira(p.moveIn.totalKobo) + (p.moveIn.unknown.length ? " *" : "")], ["Rent", (p) => naira(p.rentKobo)], ["Agency fee", (p) => fee(p, "agency")],
    ["Legal fee", (p) => fee(p, "legal")], ["Caution", (p) => fee(p, "caution")], ["Service charge", (p) => fee(p, "service")], ["Area", (p) => p.area ?? "—"], ["Bedrooms", (p) => String(p.bedrooms ?? "—")],
    ["Bathrooms", (p) => String(p.bathrooms ?? "—")], ["Condition", (p) => p.condition ?? "—"], ["Furnishing", (p) => (p.furnishing ?? "—").replace("_", "-")], ["Parking", (p) => (p.parking ? "Yes" : "No")],
    ["Security", (p) => (p.security ?? []).join(", ") || "—"], ["Available from", (p) => p.availableFrom ?? "Now"], ["Checks done", (p) => (p.verification ?? []).join(", ") || "None yet"]];
  return (
    <BaseLayout>
      <CompareFromStorage hasIds={list.length > 0} />
      <div className="mx-auto flex w-full max-w-8xl flex-col gap-4 px-4 py-8">
        <div className="flex items-end justify-between"><div><h1 className="text-xl font-semibold text-slate-900">Compare properties</h1><p className="text-xs text-muted-foreground">Up to four rentals, including every fee you’ll pay to move in.</p></div>{ps.length > 0 && <ClearCompare />}</div>
        {!ps.length ? <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-xs text-muted-foreground">Nothing to compare yet. Tap “Compare” on a rental listing.</p> : (
          <div className="overflow-x-auto rounded-2xl border bg-white">
            <table className="w-full min-w-[640px] text-xs">
              <thead><tr><th className="w-36" />{ps.map((p: any) => <th key={p.id} className="p-3 text-left align-top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.cover ? <CdnImg w={300} src={p.cover} alt="" className="mb-2 h-24 w-full rounded-lg object-cover" /> : null}
                <Link href={propertyPath(p)} className="font-semibold text-slate-800 hover:text-primary">{p.title}</Link></th>)}</tr></thead>
              <tbody>{rows.map(([l, f], i) => <tr key={l} className={i % 2 ? "" : "bg-slate-50"}><td className="p-3 text-muted-foreground">{l}</td>{ps.map((p: any) => <td key={p.id} className="p-3 text-slate-800">{f(p)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
        <p className="text-[10px] text-muted-foreground">* The lister didn’t state every fee. “Checks done” lists exactly what RentCreeb has checked; none of them alone proves ownership.</p>
      </div>
    </BaseLayout>
  );
}
