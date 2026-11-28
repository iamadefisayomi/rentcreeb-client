"use server";

import { api, ApiError } from "@/lib/backend";

/**
 * Legal support requests and career applications from the website. Both go through the backend's contact form
 * (/web/contact): the RentCreeb inbox gets the details with reply-to set to the sender, and the sender gets a
 * confirmation email. No database row or file upload: CVs are shared as links.
 */
type Field = [label: string, value: string | undefined | null];

const body = (fields: Field[], message?: string) =>
  [...fields.filter(([, v]) => v && String(v).trim()).map(([k, v]) => `${k}: ${String(v).trim()}`), ...(message ? ["", message.trim()] : [])].join("\n");

async function send(subject: string, b: { name: string; email: string; phone?: string; message: string }) {
  try {
    await api("/web/contact", { body: { ...b, subject }, auth: "none" });
    return { success: true as const, message: "Thanks! We have received your message and emailed you a confirmation." };
  } catch (err) {
    if (err instanceof ApiError && err.status === 429) return { success: false as const, message: "Too many requests. Please wait a few minutes and try again." };
    return { success: false as const, message: err instanceof Error ? err.message : "Could not send your message. Please try again." };
  }
}

export async function requestLegalSupport(d: {
  name: string; email: string; phone?: string; role: string; topic: string; location?: string; urgent?: boolean; details: string;
}) {
  if (!d.name?.trim() || !d.email?.trim() || !d.details?.trim() || d.details.trim().length < 20) {
    return { success: false as const, message: "Add your name, email and a short description (at least 20 characters)." };
  }
  return send(`Legal support: ${d.topic}${d.urgent ? " (time-sensitive)" : ""}`, {
    name: d.name, email: d.email, phone: d.phone,
    message: body([["Request type", "Legal support"], ["Topic", d.topic], ["I am a", d.role], ["Property location", d.location], ["Time-sensitive", d.urgent ? "Yes" : "No"]], d.details),
  });
}

export async function applyForCareer(d: {
  name: string; email: string; phone?: string; team: string; location?: string; profileUrl?: string; cvUrl?: string; message: string;
}) {
  if (!d.name?.trim() || !d.email?.trim() || !d.message?.trim()) return { success: false as const, message: "Add your name, email and a short note about yourself." };
  for (const u of [d.profileUrl, d.cvUrl]) {
    if (u && !/^https?:\/\/\S+$/i.test(u.trim())) return { success: false as const, message: "Links must start with http:// or https://" };
  }
  return send(`Career application: ${d.team}`, {
    name: d.name, email: d.email, phone: d.phone,
    message: body([["Request type", "Career application"], ["Team", d.team], ["Location", d.location], ["LinkedIn / portfolio", d.profileUrl], ["CV link", d.cvUrl]], d.message),
  });
}
