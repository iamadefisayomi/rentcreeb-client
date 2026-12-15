"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/backend";

/**
 * Careers: applying (with a CV file, signed in) and the applicant's private application page, identified by the secret
 * token in its link (also listed for the account under "Your applications").
 */
type Result<T = undefined> = { success: true; message: string; data?: T } | { success: false; message: string };

const MAX_FILE = 10 * 1024 * 1024;
const CV_TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const ATTACH_TYPES = [...CV_TYPES, "image/jpeg", "image/png", "image/webp"];
const ext = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

export type MyApplication = { id: string; roleId: string | null; roleTitle: string; stage: string; stageLabel: string; appliedAt: string; updatedAt: string; statusUrl: string };

/** The signed-in account's applications (empty when signed out). */
export async function getMyApplications(): Promise<MyApplication[] | null> {
  try { return (await api<{ applications: MyApplication[] }>("/web/careers/mine", { auth: "required" })).applications ?? []; }
  catch { return null; }
}

function failure(err: unknown): { success: false; message: string } {
  if (err instanceof ApiError && err.status === 401) return { success: false, message: "Please sign in again to apply." };
  if (err instanceof ApiError && err.status === 429) return { success: false, message: "Too many attempts. Please wait a little and try again." };
  if (err instanceof ApiError && err.code === "MIGRATION_REQUIRED") return { success: false, message: "Applications are not open yet. Please try again later or email enquiry@rentcreeb.com." };
  return { success: false, message: err instanceof Error ? err.message : "Something went wrong. Please try again." };
}
const tokenOk = (t: string) => /^[\w-]{30,60}$/.test(t);

/** Checks a file from a form; returns an error message or null. */
function checkFile(f: File, cv: boolean) {
  if (f.size > MAX_FILE) return "Files can be up to 10 MB.";
  const okType = (cv ? CV_TYPES : ATTACH_TYPES).includes(f.type) || (cv ? ["pdf", "doc", "docx"] : ["pdf", "doc", "docx", "jpg", "jpeg", "png", "webp"]).includes(ext(f.name));
  if (!okType) return cv ? "Upload your CV as a PDF or Word document." : "Attach a PDF, Word document or image.";
  return null;
}

/** Apply for a role (or a general application). The form sends: roleId?, name, email, phone, location, team, profileUrl, cvLink, coverLetter, cv (file), website (honeypot). */
export async function submitApplication(form: FormData): Promise<Result<{ statusUrl: string | null }>> {
  const out = new FormData();
  for (const k of ["roleId", "name", "email", "phone", "location", "team", "profileUrl", "cvLink", "coverLetter", "website"]) {
    const v = form.get(k);
    if (typeof v === "string" && v.trim()) out.append(k, v.trim());
  }
  const cv = form.get("cv");
  if (cv instanceof File && cv.size > 0) {
    const bad = checkFile(cv, true);
    if (bad) return { success: false, message: bad };
    out.append("cv", cv, cv.name);
  }
  if (!out.get("name") || !out.get("email") || !out.get("coverLetter")) return { success: false, message: "Add your name, email and a short note about yourself." };
  if (!out.get("cv") && !out.get("cvLink")) return { success: false, message: "Upload your CV, or add a link to it." };
  const link = out.get("cvLink"); const profile = out.get("profileUrl");
  for (const u of [link, profile]) if (typeof u === "string" && !/^https?:\/\/\S+$/i.test(u)) return { success: false, message: "Links must start with http:// or https://" };
  try {
    const r = await api<{ ok: boolean; statusUrl?: string }>("/web/careers/apply", { method: "POST", body: out, auth: "required" });
    return { success: true, message: "Application received", data: { statusUrl: r.statusUrl ?? null } };
  } catch (e) {
    return failure(e);
  }
}

/** "Find my application": emails the links for every application under this email (same answer either way). */
export async function sendStatusLink(email: string): Promise<Result> {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return { success: false, message: "Enter the email you applied with." };
  try {
    await api("/web/careers/status-link", { method: "POST", body: { email: email.trim() }, auth: "none" });
    return { success: true, message: "If we have an application under that email, we have sent you the link. Check your inbox (and spam folder)." };
  } catch (e) {
    return failure(e);
  }
}

const portal = (token: string) => `/careers/applications/${token}`;

export async function sendApplicantMessage(token: string, form: FormData): Promise<Result> {
  if (!tokenOk(token)) return { success: false, message: "This link is not valid." };
  const out = new FormData();
  const body = String(form.get("body") ?? "").trim();
  if (body) out.append("body", body.slice(0, 5000));
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    const bad = checkFile(file, false);
    if (bad) return { success: false, message: bad };
    out.append("file", file, file.name);
  }
  if (!body && !out.get("file")) return { success: false, message: "Write a message or attach a file." };
  try {
    await api(`/web/careers/applications/${token}/messages`, { method: "POST", body: out, auth: "none" });
    revalidatePath(portal(token));
    return { success: true, message: "Message sent" };
  } catch (e) {
    return failure(e);
  }
}

export async function respondToInterview(token: string, interviewId: string, response: "confirmed" | "reschedule_requested", note?: string): Promise<Result> {
  if (!tokenOk(token) || !/^[\w-]{10,60}$/.test(interviewId)) return { success: false, message: "This link is not valid." };
  try {
    await api(`/web/careers/applications/${token}/interviews/${interviewId}`, { method: "POST", body: { response, note: note?.trim() || undefined }, auth: "none" });
    revalidatePath(portal(token));
    return { success: true, message: response === "confirmed" ? "Interview confirmed" : "We will get back to you with another time" };
  } catch (e) {
    return failure(e);
  }
}

export async function respondToOffer(token: string, decision: "accept" | "decline", note?: string): Promise<Result> {
  if (!tokenOk(token)) return { success: false, message: "This link is not valid." };
  try {
    await api(`/web/careers/applications/${token}/offer`, { method: "POST", body: { decision, note: note?.trim() || undefined }, auth: "none" });
    revalidatePath(portal(token));
    return { success: true, message: decision === "accept" ? "Offer accepted. Welcome to RentCreeb!" : "Offer declined" };
  } catch (e) {
    return failure(e);
  }
}

export async function withdrawApplication(token: string, reason?: string): Promise<Result> {
  if (!tokenOk(token)) return { success: false, message: "This link is not valid." };
  try {
    await api(`/web/careers/applications/${token}/withdraw`, { method: "POST", body: { reason: reason?.trim() || undefined }, auth: "none" });
    revalidatePath(portal(token));
    return { success: true, message: "Application withdrawn" };
  } catch (e) {
    return failure(e);
  }
}
