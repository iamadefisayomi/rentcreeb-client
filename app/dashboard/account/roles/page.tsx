import { Metadata } from "next";
import { getMyRoles } from "@/actions/teams";
import { MyRoles } from "@/sections/teams/RolesAndTeam";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My roles", description: "Switch or add a role on your RentCreeb account" };

export default async function Page() {
  const r = await getMyRoles();
  if (!r) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">Could not load your roles.</p>;
  return <MyRoles active={r.active} roles={r.roles} />;
}
