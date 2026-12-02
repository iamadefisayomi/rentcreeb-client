"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";

/**
 * Tenant OS on the website (migration 053): move-in costs, comparison, rental applications (tenant and owner sides)
 * and complaints. Identity and rental history stay separate; owners only see what applicants choose to share.
 */
type R<T> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({
  success: false, code: e instanceof ApiError ? e.code : undefined,
  message: e instanceof ApiError && e.code === "VERIFICATION_REQUIRED" ? "Verify your identity (NIN) first. Go to Account → Verification."
    : e instanceof ApiError && e.code === "PROFILE_INCOMPLETE" ? `${e.message}. Complete it in the RentCreeb app (Profile → Tenant profile).`
    : e instanceof Error ? e.message : "Something went wrong",
});
const soft404 = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.status === 503);

export async function getMoveInCost(propertyId: string) {
  try { return await api<any>(`/tenant/move-in-cost/${propertyId}`, { revalidate: 120 }); } catch { return null; }
}
export async function compareProperties(ids: string[]) {
  try { return (await api<{ properties: any[] }>("/tenant/compare", { query: { ids: ids.join(",") }, revalidate: 60 })).properties; } catch { return []; }
}

// ───────── Applications (tenant) ─────────
export async function getMyApplications(): Promise<R<{ applications: any[]; consentText: string }>> {
  try { return { success: true, data: await api("/tenant/applications", { auth: "required" }) }; }
  catch (e) { if (soft404(e)) return { success: true, data: { applications: [], consentText: "" } }; return fail(e); }
}
export async function getMyDocuments(): Promise<any[]> {
  try { return (await api<{ documents: any[] }>("/documents", { auth: "required" })).documents ?? []; } catch { return []; }
}
export async function getApplication(id: string): Promise<R<any>> {
  try { return { success: true, data: await api(`/tenant/applications/${id}`, { auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function applyToProperty(b: { propertyId: string; moveInDate?: string; durationMonths?: number; householdSize?: number; message?: string; documentIds: string[]; consent: boolean; submit: boolean }): Promise<R<{ id: string }>> {
  try {
    const r = await api<{ application: { id: string } }>("/tenant/applications", { body: b, auth: "required" });
    revalidatePath("/dashboard/engagement/applications");
    return { success: true, data: { id: r.application.id }, message: b.submit ? "Application sent" : "Saved as draft" };
  } catch (e) { return fail(e); }
}
const act = async (path: string, body: unknown, id: string, message: string): Promise<R<{ tenancyId?: string }>> => {
  try {
    const r = await api<{ tenancyId?: string }>(path, { body: body ?? {}, auth: "required" });
    revalidatePath(`/dashboard/engagement/applications/${id}`); revalidatePath("/dashboard/engagement/applications"); revalidatePath("/dashboard/tools/applications");
    return { success: true, data: { tenancyId: r?.tenancyId }, message };
  } catch (e) { return fail(e); }
};
export async function submitApplication(id: string, consent: boolean) { return act(`/tenant/applications/${id}/submit`, { consent }, id, "Application sent"); }
export async function withdrawApplication(id: string) { return act(`/tenant/applications/${id}/withdraw`, {}, id, "Withdrawn"); }
export async function answerOffer(id: string, answer: "accept" | "decline") { return act(`/tenant/applications/${id}/offer/${answer}`, {}, id, answer === "accept" ? "Offer accepted: welcome home. Your tenancy is in the RentCreeb app." : "Offer declined"); }
export async function applicationDocumentUrl(id: string, docId: string): Promise<R<{ url: string }>> {
  try { return { success: true, data: await api(`/tenant/applications/${id}/documents/${docId}/url`, { auth: "required" }) }; } catch (e) { return fail(e); }
}

// ───────── Applications (owner) ─────────
export async function getReceivedApplications(status?: string): Promise<R<{ applications: any[] }>> {
  try { return { success: true, data: await api("/tenant/received-applications", { query: { status }, auth: "required" }) }; }
  catch (e) { if (soft404(e)) return { success: true, data: { applications: [] } }; return fail(e); }
}
export async function requestInfo(id: string, message: string, documents: string[]) { return act(`/tenant/applications/${id}/request-info`, { message, documents }, id, "Request sent"); }
export async function decideApplication(id: string, b: { decision: "approve" | "reject"; note?: string; offer?: Record<string, unknown> }) {
  return act(`/tenant/applications/${id}/decide`, b, id, b.decision === "approve" ? "Offer sent" : "Declined");
}

// ───────── Complaints ─────────
export async function getCases(): Promise<R<{ cases: any[]; emergency: string }>> {
  try { return { success: true, data: await api("/tenant/cases", { auth: "required" }) }; }
  catch (e) { if (soft404(e)) return { success: true, data: { cases: [], emergency: "" } }; return fail(e); }
}
export async function getCase(id: string): Promise<R<any>> {
  try { return { success: true, data: await api(`/tenant/cases/${id}`, { auth: "required" }) }; } catch (e) { return fail(e); }
}
export async function openCase(b: { category: string; title: string; description: string; urgent: boolean; subjectType?: string; subjectId?: string }): Promise<R<{ id: string; ref: string }>> {
  try { const r = await api<{ case: { id: string; ref: string } }>("/tenant/cases", { body: { ...b, evidence: [] }, auth: "required" }); revalidatePath("/dashboard/engagement/complaints"); return { success: true, data: r.case, message: `Case ${r.case.ref} opened` }; }
  catch (e) { return fail(e); }
}
export async function caseMessage(id: string, body: string): Promise<R<null>> {
  try { await api(`/tenant/cases/${id}/message`, { body: { body, evidence: [] }, auth: "required" }); revalidatePath(`/dashboard/engagement/complaints/${id}`); return { success: true, data: null, message: "Sent" }; } catch (e) { return fail(e); }
}
export async function appealCase(id: string, reason: string): Promise<R<null>> {
  try { await api(`/tenant/cases/${id}/appeal`, { body: { reason }, auth: "required" }); revalidatePath(`/dashboard/engagement/complaints/${id}`); return { success: true, data: null, message: "Appeal sent" }; } catch (e) { return fail(e); }
}
