import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Briefcase, Building2, ChevronLeft, ChevronRight, MapPin, Search, Star, Users } from "lucide-react";
import BaseLayout from "@/sections/layout";
import { findAgents, type Agent } from "@/actions/agents";
import { cn } from "@/lib/utils";
import CdnImg from "@/components/CdnImg";

export const metadata: Metadata = {
  alternates: { canonical: "/agents" },
  title: "Find an agent",
  description: "Find verified property agents and estate managers in your area. See their listings, ratings and reviews from real inspections.",
};

const ROLES: [string, string][] = [["", "Agents & estate managers"], ["agent", "Agents"], ["estate_manager", "Estate managers"], ["landlord", "Landlords"]];
const ROLE_LABEL: Record<string, string> = { agent: "Agent", estate_manager: "Estate manager", landlord: "Landlord" };

type SP = { q?: string; location?: string; role?: string; verified?: string; page?: string };

export default async function AgentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const res = await findAgents({ q: sp.q, location: sp.location, role: sp.role, verified: sp.verified === "1", page });
  const qs = (p: number) => "?" + new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <section className="w-full bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 pb-20 pt-14">
          <div className="mx-auto flex w-full max-w-8xl flex-col items-start gap-3">
            <p className="text-xs font-medium uppercase text-primary">Find an agent</p>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">Work with agents you can trust.</h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-400">Browse agents and estate managers on RentCreeb. Verified agents have confirmed their identity, and every rating comes from a real inspection.</p>
          </div>
        </section>

        <div className="mx-auto -mt-12 flex w-full max-w-8xl flex-col gap-5 px-4 pb-16">
          {/* Search (a plain GET form: results are shareable links and work without JavaScript) */}
          <form className="grid gap-2 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_auto_auto]" role="search">
            <label className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
              <input name="q" defaultValue={sp.q} placeholder="Name or agency" aria-label="Name or agency" className="h-10 w-full rounded-xl border-2 border-slate-100 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-primary" />
            </label>
            <label className="relative"><MapPin className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
              <input name="location" defaultValue={sp.location} placeholder="Area or city, e.g. Lekki" aria-label="Location" className="h-10 w-full rounded-xl border-2 border-slate-100 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-primary" />
            </label>
            <select name="role" defaultValue={sp.role ?? ""} aria-label="Type" className="h-10 rounded-xl border-2 border-slate-100 bg-slate-50 px-3 text-xs outline-none focus:border-primary">
              {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <label className="flex items-center gap-2 px-1 text-[11px] text-slate-700"><input type="checkbox" name="verified" value="1" defaultChecked={sp.verified === "1"} className="size-3.5 accent-[hsl(var(--primary))]" />Verified only</label>
            <button className="h-10 rounded-xl bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90">Search</button>
          </form>

          {!res.success ? (
            <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{res.message}</p>
          ) : (
            <>
              <p className="text-[11px] text-muted-foreground">{res.data.total} {res.data.total === 1 ? "result" : "results"}{sp.location ? ` in “${sp.location}”` : ""}</p>
              {res.data.agents.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{res.data.agents.map((a) => <AgentCard key={a.id} a={a} />)}</div>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-2xl border bg-white p-12 text-center">
                  <Users className="size-7 text-slate-300" />
                  <p className="text-xs font-semibold text-slate-700">No agents match your search</p>
                  <p className="text-[11px] text-muted-foreground">Try a nearby area, or clear the filters.</p>
                  <Link href="/agents" className="text-[11px] font-medium text-primary hover:underline">Clear filters</Link>
                </div>
              )}
              {res.data.pages > 1 && (
                <nav className="flex items-center justify-center gap-2" aria-label="Pages">
                  <Link aria-disabled={page <= 1} href={qs(page - 1)} className={cn("flex size-9 items-center justify-center rounded-lg border bg-white", page <= 1 && "pointer-events-none opacity-40")}><ChevronLeft className="size-4" /></Link>
                  <span className="text-[11px] text-slate-600">Page {page} of {res.data.pages}</span>
                  <Link aria-disabled={page >= res.data.pages} href={qs(page + 1)} className={cn("flex size-9 items-center justify-center rounded-lg border bg-white", page >= res.data.pages && "pointer-events-none opacity-40")}><ChevronRight className="size-4" /></Link>
                </nav>
              )}
            </>
          )}

          <section className="flex flex-col items-start justify-between gap-3 rounded-2xl border bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">Are you an agent?</h2>
              <p className="text-[11px] text-muted-foreground">Verify your identity, choose a plan and list your properties to appear here.</p>
            </div>
            <Link href="/signup" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-xs font-medium text-white hover:bg-primary/90">Join as an agent</Link>
          </section>
        </div>
      </div>
    </BaseLayout>
  );
}

function AgentCard({ a }: { a: Agent }) {
  return (
    <Link href={`/agents/${a.id}`} className="group flex flex-col gap-3 rounded-2xl border bg-white p-5 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3">
        {a.avatar ? <CdnImg w={48} src={a.avatar} alt="" className="size-12 rounded-full object-cover" loading="lazy" /> : <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold uppercase text-primary">{a.name.slice(0, 2)}</span>}
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-sm font-semibold text-slate-800 group-hover:text-primary">{a.name}{a.verified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified" />}</p>
          <p className="truncate text-[11px] text-muted-foreground">{a.agency || ROLE_LABEL[a.role] || "Agent"}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
        {a.location && <span className="flex items-center gap-1"><MapPin className="size-3" />{a.location}</span>}
        <span className="flex items-center gap-1"><Building2 className="size-3" />{a.listingsCount} listing{a.listingsCount === 1 ? "" : "s"}</span>
        {a.experience && <span className="flex items-center gap-1"><Briefcase className="size-3" />{a.experience}</span>}
      </div>
      {a.bio && <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{a.bio}</p>}
      <div className="mt-auto flex items-center justify-between border-t pt-3">
        {a.ratingCount > 0 ? (
          <span className="flex items-center gap-1 text-[11px] text-slate-700"><Star className="size-3.5 fill-amber-400 text-amber-400" /><b>{a.rating?.toFixed(1)}</b><span className="text-muted-foreground">({a.ratingCount})</span></span>
        ) : <span className="text-[11px] text-muted-foreground">No reviews yet</span>}
        <span className="text-[11px] font-medium text-primary">View profile</span>
      </div>
    </Link>
  );
}
