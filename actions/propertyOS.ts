"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";

/**
 * Property OS + Developer OS on the website (migration 054): public project pages with live unit availability,
 * the buyer portal (reserve, pay, sign, confirm), the owner portal (approve managers, expenses, statements) and public
 * property-manager profiles. Money moves only through Paystack; offline records need the other side to confirm.
 */
type R<T> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({
  success: false, code: e instanceof ApiError ? e.code : undefined,
  message: e instanceof ApiError && e.code === "VERIFICATION_REQUIRED" ? "Verify your identity (NIN) first. Go to Account → Verification." : e instanceof Error ? e.message : "Something went wrong",
});
const soft404 = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.status === 503);
const PURCHASES = "/dashboard/engagement/purchases";

export async function getPublicProject(id: string) {
  // null = no such project (404 page); a slow or failing backend throws so the page offers a retry.
  try { return await publicApi<any>(`/devos/public/projects/${id}`, { revalidate: 60 }); } catch (e) { if (isNotFound(e)) return null; throw e; }
}
export async function getPublicUnits(id: string) {
  try { return await api<any>(`/devos/public/projects/${id}/units`, { revalidate: 30 }); } catch { return null; }
}
export async function getManagerProfile(slug: string) {
  try { return await publicApi<any>(`/pm/managers/${encodeURIComponent(slug)}`, { revalidate: 120 }); } catch (e) { if (isNotFound(e)) return null; throw e; }
}

// ───────── Buyer portal ─────────
export async function reserveUnit(unitId: string): Promise<R<{ id: string; status: string; note: string }>> {
  try { const r = await api<{ reservation: any; note: string }>(`/devos/units/${unitId}/reserve`, { body: {}, auth: "required" }); revalidatePath(PURCHASES); return { success: true, data: { id: r.reservation.id, status: r.reservation.status, note: r.note } }; }
  catch (e) { return fail(e); }
}
export async function getPurchases(): Promise<R<{ purchases: any[]; reservations: any[] }>> {
  try { return { success: true, data: await api("/devos/my-purchases", { auth: "required" }) }; }
  catch (e) { if (soft404(e)) return { success: true, data: { purchases: [], reservations: [] } }; return fail(e); }
}
export async function getPurchase(id: string): Promise<R<any>> {
  try { return { success: true, data: await api(`/devos/sales/${id}`, { auth: "required" }) }; } catch (e) { return fail(e); }
}
const act = async (path: string, body: unknown, revalidate: string, message: string): Promise<R<{ payUrl: string | null }>> => {
  try { const r = await api<{ payment?: { authorizationUrl: string } }>(path, { body: body ?? {}, auth: "required" }); revalidatePath(revalidate); return { success: true, data: { payUrl: r?.payment?.authorizationUrl ?? null }, message }; }
  catch (e) { return fail(e); }
};
export async function payReservation(id: string) { return act(`/devos/reservations/${id}/pay`, { callbackUrl: `${NEXT_PUBLIC_BASE_URL}${PURCHASES}?paid=1` }, PURCHASES, ""); }
export async function cancelReservation(id: string) { return act(`/devos/reservations/${id}/cancel`, {}, PURCHASES, "Reservation cancelled"); }
export async function payInstallment(saleId: string, installmentId: string) { return act(`/devos/installments/${installmentId}/pay`, { callbackUrl: `${NEXT_PUBLIC_BASE_URL}${PURCHASES}/${saleId}?paid=1` }, `${PURCHASES}/${saleId}`, ""); }
export async function signPurchase(saleId: string) { return act(`/devos/sales/${saleId}/sign`, { agree: true }, `${PURCHASES}/${saleId}`, "Signed"); }
export async function answerDevPayment(saleId: string, paymentId: string, answer: "confirm" | "dispute", reason?: string) { return act(`/devos/payments/${paymentId}/${answer}`, { reason }, `${PURCHASES}/${saleId}`, answer === "confirm" ? "Confirmed" : "Disputed"); }
export async function confirmAllocation(saleId: string, answer: "confirm" | "amend") { return act(`/devos/sales/${saleId}/allocation/${answer}`, {}, `${PURCHASES}/${saleId}`, answer === "confirm" ? "Allocation confirmed" : "Change requested"); }
export async function acknowledgeHandover(saleId: string) { return act(`/devos/sales/${saleId}/handover/acknowledge`, {}, `${PURCHASES}/${saleId}`, "Welcome home"); }
export async function contractUrl(saleId: string): Promise<R<{ url: string }>> {
  try { return { success: true, data: await api(`/devos/sales/${saleId}/contract`, { auth: "required" }) }; } catch (e) { return fail(e); }
}

// ───────── Owner portal ─────────
const OWNER = "/dashboard/tools/owner";
export async function getOwnerPortal(): Promise<R<any>> {
  try { const [portal, agreements] = await Promise.all([api<any>("/pm/owner-portal", { auth: "required" }), api<{ agreements: any[] }>("/pm/agreements", { auth: "required" })]); return { success: true, data: { ...portal, agreements: agreements.agreements } }; }
  catch (e) { if (soft404(e)) return { success: true, data: { properties: [], authorizations: [], pendingExpenses: [], statements: [], activity: [], agreements: [], kpis: null } }; return fail(e); }
}
export async function authorizationAction(id: string, action: "approve" | "decline" | "suspend" | "revoke") { return act(`/pm/authorizations/${id}/${action}`, {}, OWNER, "Saved"); }
export async function expenseDecision(id: string, decision: "approve" | "reject") { return act(`/pm/expenses/${id}/${decision}`, {}, OWNER, decision === "approve" ? "Approved" : "Rejected"); }
export async function statementAnswer(id: string, action: "acknowledge" | "dispute", note?: string) { return act(`/pm/statements/${id}/${action}`, { note }, OWNER, action === "acknowledge" ? "Acknowledged" : "Disputed"); }
export async function agreementAnswer(id: string, action: "accept" | "decline" | "end") { return act(`/pm/agreements/${id}/${action}`, {}, OWNER, "Saved"); }
