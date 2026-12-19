import type { Audience, Entitlements } from "@/actions/plans";

/** Plan families (migration 046) and their words. Same as the app (src/lib/plans.ts). */
export const AUDIENCE_OF_ROLE: Record<string, Audience | undefined> = {
  agent: "agent", landlord: "landlord", estate_manager: "manager", developer: "developer", investor: "investor", artisan: "artisan",
};
export const AUDIENCE_LABEL: Record<Audience, string> = {
  agent: "Agent", landlord: "Landlord", manager: "Property manager", developer: "Developer", investor: "Investor", host: "Shortlet host", artisan: "Artisan",
};
export const AUDIENCE_LEAD: Record<Audience, string> = {
  agent: "Start free with 5 listings. Upgrade for more listings, CRM tools, analytics and team seats.",
  landlord: "Manage one property free. Upgrade as your portfolio grows: rent records, reminders, reports and team seats.",
  manager: "Try it free with 3 units. Paid plans include more units, owner reporting and team workflows. Add extra units any time.",
  developer: "Your profile and drafts are free. A plan lets you publish projects and collect buyer leads.",
  investor: "Discovery is free. Investor Pro adds comparison, portfolio tracking and downloadable analysis.",
  host: "List and take bookings free; RentCreeb keeps a commission on each stay. A host plan lowers your commission and adds host tools.",
  artisan: "Free at launch: job alerts, quotes and guaranteed payment on completed jobs.",
};
/** Plan families a role can open: its own, plus shortlet hosting for listers. */
export const audiencesFor = (role?: string | null): Audience[] => {
  const own = role ? AUDIENCE_OF_ROLE[role] : undefined;
  const list: Audience[] = own ? [own] : [];
  if (role && ["agent", "landlord", "estate_manager"].includes(role)) list.push("host");
  return list;
};
/** Capacity lines for the usage card. */
export function usageLines(e: Entitlements | null | undefined) {
  if (!e?.usage) return [] as { label: string; used: number; limit: number | null }[];
  const out: { label: string; used: number; limit: number | null }[] = [];
  if (e.audience === "agent") out.push({ label: "Active listings", used: e.usage.listings, limit: e.limits.listings });
  if (e.audience === "landlord") { out.push({ label: "Properties", used: e.usage.properties, limit: e.limits.properties }); if (e.limits.units != null) out.push({ label: "Units", used: e.usage.units, limit: e.limits.units }); }
  if (e.audience === "manager") out.push({ label: "Units", used: e.usage.units, limit: e.limits.units });
  if (e.audience === "developer") out.push({ label: "Published projects", used: e.usage.projects, limit: e.limits.projects });
  return out;
}
