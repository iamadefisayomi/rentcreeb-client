"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/backend";
import Routes from "@/Routes";

/**
 * Business and personal documents (CAC certificate, licence, agreement templates, tenancy agreements…), kept in
 * RentCreeb's private storage and shared with the app's "My Documents". Files are only opened through short-lived
 * signed links.
 */
export type DocumentCategory = "cac" | "license" | "agreement" | "certificate" | "lease" | "id" | "receipt" | "utility" | "letter" | "other";
export type UserDocument = { id: string; title: string; category: DocumentCategory; mime_type: string | null; size_bytes: number | null; created_at: string };

const MAX = 15 * 1024 * 1024;
const TYPES = /^(application\/pdf|image\/(jpeg|png|webp|heic|heif)|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/;
const PAGE = Routes.dashboard["professional tools"]["professional details"];

export async function listDocuments() {
  try {
    const { documents } = await api<{ documents: UserDocument[] }>("/documents", { auth: "required" });
    return { success: true as const, data: documents ?? [] };
  } catch (e) {
    return { success: false as const, message: e instanceof Error ? e.message : "Could not load your documents" };
  }
}

/** FormData: file, title, category. */
export async function uploadDocument(form: FormData) {
  try {
    const file = form.get("file");
    const category = String(form.get("category") || "other") as DocumentCategory;
    if (!(file instanceof File) || !file.size) throw new Error("Choose a file to upload");
    if (file.size > MAX) throw new Error("Files must be 15MB or smaller");
    if (file.type && !TYPES.test(file.type)) throw new Error("Upload a PDF, Word document or photo");
    const title = String(form.get("title") || "").trim() || file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "Document";
    if (title.length < 2) throw new Error("Give the document a name");

    const up = new FormData();
    up.append("files", file, file.name || "document");
    const { files } = await api<{ files: { path: string; mime: string; size: number }[] }>("/uploads?folder=user-docs", { method: "POST", body: up, auth: "required" });
    const f = files?.[0];
    if (!f?.path) throw new Error("The upload did not complete. Please try again.");
    const { document } = await api<{ document: UserDocument }>("/documents", {
      body: { title: title.slice(0, 120), category, path: f.path, mimeType: f.mime, sizeBytes: f.size }, auth: "required",
    });
    revalidatePath(PAGE);
    return { success: true as const, data: document, message: "Document uploaded" };
  } catch (e) {
    return { success: false as const, message: e instanceof Error ? e.message : "Upload failed" };
  }
}

/** A link that works for 10 minutes. */
export async function openDocument(id: string) {
  try {
    const { url } = await api<{ url: string }>(`/documents/${encodeURIComponent(id)}/url`, { auth: "required" });
    return { success: true as const, url };
  } catch (e) {
    return { success: false as const, message: e instanceof Error ? e.message : "Could not open the document" };
  }
}

export async function deleteDocument(id: string) {
  try {
    await api(`/documents/${encodeURIComponent(id)}`, { method: "DELETE", auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, message: "Document deleted" };
  } catch (e) {
    return { success: false as const, message: e instanceof Error ? e.message : "Could not delete the document" };
  }
}
