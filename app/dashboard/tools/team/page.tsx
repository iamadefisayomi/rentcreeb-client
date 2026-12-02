import { Metadata } from "next";
import { getMyRoles, getTeam } from "@/actions/teams";
import { Team } from "@/sections/teams/RolesAndTeam";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Team", description: "Team members, seats and invitations" };

export default async function Page() {
  const [t, roles] = await Promise.all([getTeam(), getMyRoles()]);
  if (!t.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{t.message}</p>;
  return <Team data={t.data} isOwner={["agent", "landlord", "estate_manager", "developer"].includes(roles?.active ?? "")} />;
}
