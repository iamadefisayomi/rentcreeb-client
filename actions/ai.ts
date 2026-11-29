"use server";

import { api, ApiError } from "@/lib/backend";

const UNAVAILABLE = "Service unavailable. Please try again later.";

/**
 * "Use our AI to generate description": written by the RentCreeb backend's AI (NVIDIA) from the listing's details
 * and any notes. The backend allows a few uses per day; when it says no (or the AI is down) the answer is simply
 * "service unavailable".
 */
export async function generatePropertyDescription({ description = "", property }: { description?: string; property?: Record<string, unknown> }) {
  try {
    const { description: text } = await api<{ description: string }>("/web/ai/property-description", { body: { description, property }, auth: "required" });
    return { success: true as const, data: text, message: "" };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 403) return { success: false as const, data: "", message: "Only agent, landlord and estate manager accounts can use this." };
      if (err.code === "NOT_ENOUGH_DETAILS") return { success: false as const, data: "", message: err.message };
      if (err.status === 401) return { success: false as const, data: "", message: "Please sign in again." };
    }
    return { success: false as const, data: "", message: UNAVAILABLE };
  }
}
