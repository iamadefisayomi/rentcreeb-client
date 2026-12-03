"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";

/**
 * Business tools on the website (migration 055): email/SMS campaigns, accounting (reports, journals, account codes,
 * QuickBooks/Xero connection when switched on), spreadsheet import with preview and undo, the work assistant, and the
 * public opt-out page. Files (exports, templates) download through /api/tools/download.
 */
type R<T> = { success: true; data: T; message?: string } | { success: false; message: string; code?: string };
const fail = (e: unknown): { success: false; message: string; code?: string } => ({ success: false, code: e instanceof ApiError ? e.code : undefined, message: e instanceof Error ? e.message : "Something went wrong" });
const ok = <T>(data: T, message?: string): R<T> => ({ success: true, data, message });
const run = async <T>(fn: () => Promise<T>, message?: string, path?: string): Promise<R<T>> => {
  try { const d = await fn(); if (path) revalidatePath(path); return ok(d, message); } catch (e) { return fail(e); }
};
const T = "/dashboard/tools";

// ───────── Campaigns ─────────
export async function getCampaignHome() {
  return run(async () => {
    const [sources, list] = await Promise.all([api<any>("/campaigns/sources", { auth: "required" }), api<any>("/campaigns", { auth: "required" })]);
    return { ...sources, campaigns: list.campaigns ?? [] };
  });
}
export async function previewCampaign(b: { channel: "email" | "sms"; audience: any; body?: string }) { return run(() => api<any>("/campaigns/preview", { method: "POST", body: b, auth: "required" })); }
export async function createCampaign(b: { channel: "email" | "sms"; audience: any; subject?: string; body: string; scheduledAt?: string; send: boolean }) {
  return run(async () => {
    const { campaign } = await api<any>("/campaigns", { method: "POST", body: { channel: b.channel, audience: b.audience, subject: b.subject, body: b.body, scheduledAt: b.scheduledAt }, auth: "required" });
    if (!b.send) return { campaign, sent: null };
    const sent = await api<any>(`/campaigns/${campaign.id}/send`, { method: "POST", auth: "required" });
    return { campaign, sent };
  }, undefined, `${T}/campaigns`);
}
export async function getCampaign(id: string) { return run(() => api<any>(`/campaigns/${id}`, { auth: "required" })); }
export async function sendCampaign(id: string) { return run(() => api<any>(`/campaigns/${id}/send`, { method: "POST", auth: "required" }), "Sending", `${T}/campaigns`); }
export async function cancelCampaign(id: string) { return run(() => api<any>(`/campaigns/${id}/cancel`, { method: "POST", auth: "required" }), "Cancelled", `${T}/campaigns`); }

// ───────── Opt-out (public) ─────────
export async function getOptoutInfo(t: string) { try { return await api<{ sender: string; channel: string }>("/campaigns/optout/info", { query: { t }, auth: "none" }); } catch { return null; } }
export async function optOut(t: string, everyone: boolean) { return run(() => api<{ ok: true; message: string }>("/campaigns/optout", { method: "POST", body: { t, everyone }, auth: "none" })); }

// ───────── Accounting ─────────
export async function getAccounting(from?: string, to?: string) {
  return run(async () => {
    const [reports, accounts, connections, manual] = await Promise.all([
      api<any>("/accounting/reports", { query: { from, to }, auth: "required" }),
      api<any>("/accounting/accounts", { auth: "required" }),
      api<any>("/accounting/connections", { auth: "required" }),
      api<any>("/accounting/manual", { auth: "required" }),
    ]);
    return { reports, accounts: accounts.accounts ?? [], providers: connections.providers ?? [], journals: manual.journals ?? [] };
  });
}
export async function mapAccount(account: string, code: string | null) { return run(() => api("/accounting/mappings", { method: "PUT", body: { account, code }, auth: "required" }), "Saved", `${T}/accounting`); }
export async function addJournal(b: { date: string; memo: string; lines: { account: string; debitKobo?: number; creditKobo?: number }[] }) {
  return run(() => api("/accounting/manual", { method: "POST", body: b, auth: "required" }), "Journal added", `${T}/accounting`);
}
export async function reverseJournal(id: string) { return run(() => api(`/accounting/manual/${id}/reverse`, { method: "POST", auth: "required" }), "Reversed", `${T}/accounting`); }
export async function connectBooks(provider: "xero" | "quickbooks") { return run(() => api<{ url: string }>(`/accounting/connect/${provider}`, { auth: "required" })); }
export async function syncBooks(provider: "xero" | "quickbooks", period: string) { return run(async () => { const r = await api<any>(`/accounting/sync/${provider}`, { method: "POST", body: { period }, auth: "required" }); return r; }, undefined, `${T}/accounting`); }
export async function disconnectBooks(provider: "xero" | "quickbooks") { return run(() => api(`/accounting/connections/${provider}`, { method: "DELETE", auth: "required" }), "Disconnected", `${T}/accounting`); }

// ───────── Import ─────────
export async function getImportHome() {
  return run(async () => {
    const [kinds, jobs] = await Promise.all([api<any>("/imports/kinds", { auth: "required" }), api<any>("/imports/jobs", { auth: "required" })]);
    const needs = new Set((kinds.kinds ?? []).map((k: any) => k.needs));
    const [properties, projects] = await Promise.all([
      needs.has("property") ? api<any>("/pm/workspace", { auth: "required" }).then((w) => (w.properties ?? []).map((p: any) => ({ id: p.id, name: p.title })), () => []) : Promise.resolve([]),
      needs.has("project") ? api<any>("/devos/dashboard", { auth: "required" }).then((d) => (d.projects ?? []).map((p: any) => ({ id: p.id, name: p.name })), () => []) : Promise.resolve([]),
    ]);
    return { kinds: kinds.kinds ?? [], maxRows: kinds.maxRows, undoHours: kinds.undoHours, jobs: jobs.jobs ?? [], properties, projects };
  });
}
/** form: file, kind, propertyId?, projectId? */
export async function previewImport(form: FormData) {
  const kind = String(form.get("kind") ?? ""); form.delete("kind");
  return run(() => api<any>(`/imports/${encodeURIComponent(kind)}/preview`, { method: "POST", body: form, auth: "required" }));
}
export async function commitImport(form: FormData) {
  const kind = String(form.get("kind") ?? ""); form.delete("kind");
  return run(async () => { const r = await api<any>(`/imports/${encodeURIComponent(kind)}/commit`, { method: "POST", body: form, auth: "required" }); return r; }, undefined, `${T}/import`);
}
export async function undoImport(id: string) { return run(() => api<any>(`/imports/jobs/${id}/undo`, { method: "POST", auth: "required" }), "Import undone", `${T}/import`); }

// ───────── Work assistant ─────────
export async function getAssistantStatus() { return run(() => api<{ enabled: boolean; starters: string[]; dailyLimit: number }>("/copilot/status", { auth: "required" })); }
export async function askAssistant(text: string, history: { role: "user" | "assistant"; content: string }[]) { return run(() => api<{ text: string; proposals: any[] }>("/copilot/ask", { method: "POST", body: { text, history }, auth: "required" })); }
export async function decideSuggestion(id: string, confirm: boolean) {
  return run(() => api<any>(`/copilot/actions/${id}/${confirm ? "confirm" : "dismiss"}`, { method: "POST", auth: "required" }), confirm ? "Done" : "Dismissed");
}
