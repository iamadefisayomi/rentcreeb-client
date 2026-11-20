"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { errorMessage } from "@/constants";
import { api } from "@/lib/backend";
import type { NotificationType } from "@/sections/dashboard/formSchemas";

/**
 * Alerts & Notifications. The website's toggles are saved on the account (shared with the app). Those that match
 * an app setting also switch that setting, so they really change which notifications you get.
 */
const MAP: Partial<Record<keyof NotificationType, string[]>> = {
  getNews: ["platform_updates"],
  getAccountUpdate: ["payment_confirmations", "refund_status", "escrow_updates"],
  getClientEmail: ["channel_email"],
  getMeetupNews: ["tips"],
  getListingUpdates: ["inspection_confirmations"],
  getInquiryNotification: ["new_messages"],
  getCommentNotification: ["new_review"],
  getMentionNotification: ["message_reminders"],
  getExpiryNotification: ["booking_reminders"],
  getScheduleNotification: ["cancellations"],
  getOpportunity: ["promotions"],
};
const KEYS = [
  "getNews", "getAccountUpdate", "getClientEmail", "getMeetupNews", "getListingUpdates", "getInquiryNotification", "getCommentNotification",
  "getMentionNotification", "getExpiryNotification", "getScheduleNotification", "getBookmarkNotification", "getMarketInsight", "getOpportunity",
  "getInsiderNews", "getInspirations",
] as const;

export async function getNotifications() {
  try {
    const { prefs, web } = await api("/users/me/notification-prefs", { auth: "required" });
    const out = {} as Record<(typeof KEYS)[number], boolean>;
    for (const k of KEYS) {
      const backend = MAP[k]?.[0];
      out[k] = typeof web?.[k] === "boolean" ? web[k] : backend ? !!prefs?.[backend] : false;
    }
    return { success: true, message: null, data: out as NotificationType };
  } catch (err: any) {
    return { ...errorMessage(err.message), data: {} as NotificationType };
  }
}

export async function updateNotifications(data: Partial<NotificationType>) {
  try {
    const web: Record<string, boolean> = {};
    const prefs: Record<string, boolean> = {};
    for (const k of KEYS) {
      if (typeof data[k] !== "boolean") continue;
      web[k] = data[k] as boolean;
      for (const p of MAP[k] ?? []) prefs[p] = data[k] as boolean;
    }
    await api("/users/me/notification-prefs", { method: "PUT", body: { prefs, web }, auth: "required" });
    revalidatePath(Routes.dashboard.settings["alarm & nofitications"]);
    return { success: true, message: null, data: null };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}
