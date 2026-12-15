"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Clock, MapPin, Search, Wallet } from "lucide-react";
import type { CareerRole } from "@/lib/careers";

const ago = (iso: string) => {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86400000);
  return days <= 0 ? "Posted today" : days === 1 ? "Posted yesterday" : days < 30 ? `Posted ${days} days ago` : `Posted ${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
};

/** Open roles as cards linking to their own page, with team and workplace filters and a search box. */
export default function OpenRoles({ roles }: { roles: CareerRole[] }) {
  const [team, setTeam] = useState("All");
  const [place, setPlace] = useState("Any");
  const [q, setQ] = useState("");
  const teams = useMemo(() => ["All", ...Array.from(new Set(roles.map((r) => r.team)))], [roles]);
  const places = useMemo(() => ["Any", ...Array.from(new Set(roles.map((r) => r.workplace)))], [roles]);
  const shown = roles.filter((r) =>
    (team === "All" || r.team === team) && (place === "Any" || r.workplace === place) &&
    (!q.trim() || `${r.title} ${r.team} ${r.location} ${r.summary}`.toLowerCase().includes(q.trim().toLowerCase())));
  const chip = (on: boolean) => `h-8 rounded-full border px-3 text-[11px] font-medium transition-colors ${on ? "border-primary bg-primary text-white" : "bg-white text-slate-600 hover:border-slate-300"}`;

  return (
    <div className="flex flex-col gap-4">
      {roles.length > 2 && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {teams.map((t) => <button key={t} type="button" onClick={() => setTeam(t)} className={chip(team === t)}>{t}</button>)}
            {places.length > 2 && <span className="mx-1 hidden w-px bg-slate-200 md:block" />}
            {places.length > 2 && places.map((p) => <button key={p} type="button" onClick={() => setPlace(p)} className={chip(place === p)}>{p}</button>)}
          </div>
          <label className="flex h-9 items-center gap-2 rounded-lg border bg-white px-3 md:w-64">
            <Search className="size-3.5 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roles" className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400" />
          </label>
        </div>
      )}

      {shown.length === 0 && <p className="rounded-2xl border border-dashed p-8 text-center text-xs text-muted-foreground">No roles match. Try another filter.</p>}

      <div className="grid gap-3">
        {shown.map((role) => (
          <Link key={role.id} href={`/careers/${role.id}`}
            className="group flex flex-col gap-4 rounded-2xl border bg-white p-5 transition-all hover:border-primary/40 hover:shadow-md md:flex-row md:items-center md:justify-between md:p-6">
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">{role.team}</span>
                <span className="text-[11px] text-muted-foreground">{ago(role.postedAt)}</span>
              </div>
              <h3 className="text-base font-semibold text-slate-800 group-hover:text-primary">{role.title}</h3>
              <p className="line-clamp-2 max-w-3xl text-xs leading-relaxed text-muted-foreground">{role.summary}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-slate-400" />{role.location} · {role.workplace}</span>
                <span className="inline-flex items-center gap-1"><Clock className="size-3.5 text-slate-400" />{role.type}</span>
                {role.salary && <span className="inline-flex items-center gap-1 font-medium text-slate-700"><Wallet className="size-3.5 text-slate-400" />{role.salary}</span>}
              </div>
            </div>
            <span className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-5 text-xs font-medium text-white group-hover:bg-primary/90">
              View & apply <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Briefcase className="size-3.5" /> {roles.length} open role{roles.length === 1 ? "" : "s"}</p>
    </div>
  );
}
