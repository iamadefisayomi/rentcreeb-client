import { Metadata } from "next";
import Link from "next/link";
import { getMyJobs } from "@/actions/artisans";
import { StatusPill } from "@/sections/artisans/Jobs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My jobs", description: "Jobs you've posted and artisans you've hired" };

export default async function Page() {
  const r = await getMyJobs();
  if (!r.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>;
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="text-sm font-semibold text-slate-800">My jobs</h1><p className="text-xs text-muted-foreground">Jobs you posted and artisans you hired.</p></div>
        <div className="flex gap-2"><Link href="/artisans" className="rounded-lg border px-3 py-2 text-xs font-medium text-slate-700">Find an artisan</Link><Link href="/dashboard/engagement/jobs/new" className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white">Post a job</Link></div>
      </div>
      {!r.data.length && <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-xs text-muted-foreground">No jobs yet.</p>}
      <ul className="flex flex-col gap-2">
        {r.data.map((j: any) => (
          <li key={j.id}><Link href={`/dashboard/engagement/jobs/${j.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs hover:border-primary/40">
            <div><p className="font-semibold text-slate-800">{j.title}</p><p className="text-muted-foreground">{[j.category, j.properties?.title ?? j.area ?? j.properties?.area].filter(Boolean).join(" · ")}{j.status === "open" ? ` · ${j.job_quotes?.[0]?.count ?? 0} quotes` : ""}</p></div>
            <StatusPill status={j.status} />
          </Link></li>
        ))}
      </ul>
    </div>
  );
}
