import { Metadata } from "next";
import Link from "next/link";
import { getCase } from "@/actions/tenant";
import { CaseActions } from "@/sections/tenant/Tenant";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Case", description: "Your complaint" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await getCase(id);
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  const c = r.data.case;
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div><Link href="/dashboard/engagement/complaints" className="text-[11px] text-primary">← Complaints</Link><h1 className="text-sm font-semibold text-slate-800">{c.ref} · {c.title}</h1>
        <p className="text-xs text-muted-foreground">Status: {String(c.status).replace(/_/g, " ")}</p></div>
      <p className="rounded-2xl border bg-white p-4 text-xs text-slate-700">{c.description}</p>
      {c.resolution && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800"><b>Resolution:</b> {c.resolution}</p>}
      <section className="rounded-2xl border bg-white p-4"><h2 className="mb-1 text-xs font-semibold text-slate-800">Updates</h2>
        {(r.data.events ?? []).map((e: any) => <div key={e.id} className="border-b py-1.5 text-xs last:border-0"><span className="text-muted-foreground">{new Date(e.created_at).toLocaleString("en-NG")} · {e.kind}</span>{e.body ? <p className="text-slate-700">{e.body}</p> : null}</div>)}</section>
      <CaseActions c={c} />
    </div>
  );
}
