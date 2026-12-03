"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { api } from "@/lib/backend";

/** One account, several roles + team seats on the website (migration 049). Same backend as the app. */
export type TeamPermission = "listings" | "bookings" | "tenancies" | "finance";
export type TeamOverview = {
  team: { id: string; name: string } | null; seats: { used: number; limit: number | null; plan: string } | null;
  members: { id: string; status: string; permissions: TeamPermission[]; name: string; avatarUrl: string | null; contact: string | null }[];
  memberships: { id: string; status: string; permissions: TeamPermission[]; teamName: string; owner: { id: string; name: string; role: string } | null }[];
};
type R<T = null> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: any): { success: false; message: string; code?: string } => ({ success: false, message: e?.message ?? "Something went wrong", code: e?.code });
/** Keeps the route guard's role hint in step with the active role. */
const setRoleHint = async (role: string) => { (await cookies()).set('rc_user', role, { path: '/', sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30 }); };
const done = (path: string, message: string): R => { revalidatePath(path); revalidatePath("/dashboard", "layout"); return { success: true, data: null, message }; };

export async function switchRole(role: string): Promise<R> {
  try { await api("/users/me/role", { body: { role }, auth: "required" }); await setRoleHint(role); return done("/dashboard", "Switched"); } catch (e) { return fail(e); }
}
export async function addRole(role: string): Promise<R> {
  try { await api("/users/me/roles", { body: { role, activate: true }, auth: "required" }); await setRoleHint(role); return done("/dashboard", "Role added"); } catch (e) { return fail(e); }
}
export async function getMyRoles(): Promise<{ active: string; roles: string[] } | null> {
  try { const { profile } = await api<{ profile: { role: string; roles?: string[] } }>("/users/me", { auth: "required" }); return { active: profile.role, roles: profile.roles ?? [profile.role] }; } catch { return null; }
}
export async function getTeam(): Promise<R<TeamOverview>> {
  try { return { success: true, data: await api<TeamOverview>("/teams/mine", { auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function inviteMember(contact: string, permissions: TeamPermission[]): Promise<R> {
  try { const r = await api<{ message: string }>("/teams/members", { body: { ...(contact.includes("@") ? { email: contact } : { phone: contact }), permissions }, auth: "required" }); return done("/dashboard/tools/team", r.message); }
  catch (e) { return fail(e); }
}
export async function respondInvite(id: string, decision: "accept" | "decline"): Promise<R> {
  try { await api(`/teams/invites/${id}/${decision}`, { body: {}, auth: "required" }); return done("/dashboard/tools/team", decision === "accept" ? "You joined the team" : "Invitation declined"); } catch (e) { return fail(e); }
}
export async function setPermissions(id: string, permissions: TeamPermission[]): Promise<R> {
  try { await api(`/teams/members/${id}`, { method: "PATCH", body: { permissions }, auth: "required" }); return done("/dashboard/tools/team", "Permissions updated"); } catch (e) { return fail(e); }
}
export async function removeMember(id: string): Promise<R> {
  try { await api(`/teams/members/${id}`, { method: "DELETE", auth: "required" }); return done("/dashboard/tools/team", "Done"); } catch (e) { return fail(e); }
}
