import { Metadata } from "next";
import Link from "next/link";
import { getCases } from "@/actions/tenant";
import { CASE_CATS, CaseForm } from "@/sections/tenant/Tenant";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Complaints", description: "Report a problem and track your case" };

export default async function Page() {
  const r = await getCases();
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">Complaints</h1><p className="text-xs text-muted-foreground">Every complaint gets a case reference. If anyone is in danger, call 112 first: RentCreeb support doesn’t replace emergency services.</p></div>
      <CaseForm />
      <ul className="flex flex-col gap-2">
        {r.data.cases.map((c: any) => (
          <li key={c.id}><Link href={`/dashboard/engagement/complaints/${c.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs hover:border-primary/40">
            <div><p className="font-semibold text-slate-800">{c.title}</p><p className="text-muted-foreground">{c.ref} · {CASE_CATS.find(([k]) => k === c.category)?.[1] ?? c.category}</p></div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">{String(c.status).replace(/_/g, " ")}</span>
          </Link></li>
        ))}
      </ul>
    </div>
  );
}
