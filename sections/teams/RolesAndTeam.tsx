"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { addRole, inviteMember, removeMember, respondInvite, setPermissions, switchRole, type TeamOverview, type TeamPermission } from "@/actions/teams";

const ROLES: [string, string, string][] = [
  ["tenant", "Tenant", "Find homes, inspect, pay rent, RentKeepa, repairs, shortlet stays"],
  ["landlord", "Landlord", "Your properties, tenants, rent collection and maintenance"],
  ["estate_manager", "Property manager", "Manage portfolios and units for owners"],
  ["agent", "Agent", "List properties, leads, inspections and shortlet hosting"],
  ["artisan", "Artisan", "Get repair jobs, send quotes and get paid"],
  ["developer", "Developer", "Publish projects and manage buyer leads"],
  ["investor", "Investor", "Explore projects, compare and track a portfolio"],
];
const PERMS: [TeamPermission, string][] = [["listings", "Listings"], ["bookings", "Bookings"], ["tenancies", "Tenants & rent"], ["finance", "See revenue"]];

/** My roles (migration 049): switch or add a role; identity, verification, wallet and history are shared. */
export function MyRoles({ active, roles }: { active: string; roles: string[] }) {
  const { setAlert } = useAlert();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const go = async (role: string, add: boolean) => {
    setBusy(role);
    const r = add ? await addRole(role) : await switchRole(role);
    setBusy(null);
    setAlert(r.message ?? (r.success ? "Done" : "Could not change role"), r.success ? "success" : "error");
    if (r.success) { router.push("/dashboard"); router.refresh(); }
  };
  return (
    <div className="flex w-full flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">My roles</h1>
        <p className="text-xs text-muted-foreground">Use one account for everything you do on RentCreeb. Switching changes your dashboard; your identity check, wallet and history stay the same.</p></div>
      <ul className="grid gap-2 md:grid-cols-2">
        {ROLES.map(([k, t, d]) => {
          const has = roles.includes(k); const on = active === k;
          return (
            <li key={k} className={cn("flex items-center gap-3 rounded-xl border bg-white p-3", on && "border-primary ring-1 ring-primary/30")}>
              <div className="flex-1"><p className="text-xs font-semibold text-slate-800">{t}</p><p className="text-[11px] text-muted-foreground">{d}</p></div>
              {on ? <span className="text-[11px] font-semibold text-emerald-700">Active</span>
                : <Button variant={has ? "default" : "outline"} className="h-8 text-[11px]" loading={busy === k} onClick={() => go(k, !has)}>{has ? "Switch" : "Add"}</Button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Team (migration 049): seats from the plan, members and permissions, invitations, and teams I work for. */
export function Team({ data, isOwner }: { data: TeamOverview; isOwner: boolean }) {
  const { setAlert } = useAlert();
  const [pending, start] = useTransition();
  const [contact, setContact] = useState("");
  const [perms, setPerms] = useState<TeamPermission[]>(["listings"]);
  const run = (fn: () => Promise<{ success: boolean; message?: string }>) => start(async () => { const r = await fn(); setAlert(r.message ?? (r.success ? "Done" : "Something went wrong"), r.success ? "success" : "error"); });
  const full = !!data.seats && data.seats.limit != null && data.seats.used >= data.seats.limit;
  const label = (ps: TeamPermission[]) => ps.map((p) => PERMS.find(([k]) => k === p)?.[1] ?? p).join(" · ");
  return (
    <div className="flex w-full flex-col gap-4">
      <div><h1 className="text-sm font-semibold text-slate-800">Team</h1>
        <p className="text-xs text-muted-foreground">Invite colleagues to help with listings, bookings, tenants or to see revenue. Each person uses their own account; team members can never withdraw money.</p></div>

      {data.memberships.map((m) => (
        <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-xs">
          <div><p className="font-semibold text-slate-800">{m.teamName}</p><p className="text-muted-foreground">{m.owner?.name} · {label(m.permissions)}</p></div>
          {m.status === "invited" ? <div className="flex gap-2"><Button className="h-8 text-[11px]" disabled={pending} onClick={() => run(() => respondInvite(m.id, "accept"))}>Accept</Button><Button variant="outline" className="h-8 text-[11px]" disabled={pending} onClick={() => run(() => respondInvite(m.id, "decline"))}>Decline</Button></div>
            : <Button variant="ghost" className="h-8 text-[11px] text-red-600" disabled={pending} onClick={() => confirm("Leave this team?") && run(() => removeMember(m.id))}>Leave team</Button>}
        </div>
      ))}

      {isOwner && (<>
        <div className="flex items-center justify-between rounded-xl bg-primary/5 p-3 text-xs">
          <span><b>{data.seats?.used ?? 1} of {data.seats?.limit ?? "unlimited"}</b> seats used · {data.seats?.plan} plan</span>
          {full && <a href="/dashboard/tools/plan" className="font-medium text-primary">Upgrade for more seats</a>}
        </div>
        {!full && (
          <div className="flex flex-col gap-2 rounded-xl border bg-white p-3">
            <p className="text-xs font-semibold text-slate-800">Invite a team member</p>
            <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="name@email.com or 0803…" className="h-9 rounded-lg border px-2 text-xs outline-none focus:border-primary" />
            <div className="flex flex-wrap gap-1.5">{PERMS.map(([k, l]) => <button key={k} type="button" onClick={() => setPerms((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} className={cn("rounded-full border px-3 py-1 text-[11px]", perms.includes(k) ? "border-primary bg-primary text-white" : "text-slate-600")}>{l}</button>)}</div>
            <Button className="h-9 self-start text-[11px]" disabled={contact.trim().length < 5 || !perms.length} loading={pending} onClick={() => run(async () => { const r = await inviteMember(contact.trim(), perms); if (r.success) setContact(""); return r; })}>Send invitation</Button>
          </div>
        )}
        <ul className="flex flex-col gap-2">
          {data.members.map((m) => (
            <li key={m.id} className="flex flex-col gap-2 rounded-xl border bg-white p-3 text-xs">
              <div className="flex items-center justify-between"><div><p className="font-semibold text-slate-800">{m.name}</p><p className="text-muted-foreground">{m.contact}</p></div>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", m.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>{m.status === "active" ? "Active" : "Invited"}</span></div>
              <div className="flex flex-wrap gap-1.5">
                {PERMS.map(([k, l]) => { const on = m.permissions.includes(k); return <button key={k} type="button" disabled={pending} onClick={() => { const next = on ? m.permissions.filter((p) => p !== k) : [...m.permissions, k]; if (next.length) run(() => setPermissions(m.id, next)); }} className={cn("rounded-full border px-3 py-1 text-[11px]", on ? "border-primary bg-primary text-white" : "text-slate-600")}>{l}</button>; })}
                <button type="button" disabled={pending} onClick={() => confirm(`Remove ${m.name}?`) && run(() => removeMember(m.id))} className="rounded-full border border-red-300 px-3 py-1 text-[11px] text-red-600">Remove</button>
              </div>
            </li>
          ))}
        </ul>
      </>)}
      {!isOwner && !data.memberships.length && <p className="rounded-xl border border-dashed bg-white p-6 text-center text-xs text-muted-foreground">No teams yet. When someone invites you, it shows here.</p>}
    </div>
  );
}
