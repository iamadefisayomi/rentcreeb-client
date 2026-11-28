"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/backend";

/**
 * Notifications on the website, the same as the app: the notification centre (/notifications) and the
 * notification preferences (/users/me/notification-prefs). Preferences gate push alerts; the inbox keeps everything.
 */
export type NotificationPrefs = Record<
  | "all" | "inspection_confirmations" | "booking_reminders" | "cancellations"
  | "payment_confirmations" | "rentsave_deductions" | "escrow_updates" | "refund_status"
  | "ticket_status" | "artisan_assigned" | "repair_completed" | "new_messages" | "message_reminders"
  | "new_review" | "review_reminders" | "platform_updates" | "tips" | "promotions"
  | "channel_push" | "channel_email" | "channel_sms",
  boolean
>;
export type NotificationCategory = "payments" | "bookings" | "maintenance" | "messages" | "reviews" | "account";
export type NotificationItem = {
  id: string; type: string; title: string; body: string; data: Record<string, unknown> | null;
  read_at: string | null; created_at: string; category: NotificationCategory;
};
export type NotificationPage = {
  notifications: NotificationItem[]; page: number; hasMore: boolean; unreadCount: number; unreadByCategory: Record<NotificationCategory, number>;
};

const PAGE = "/dashboard/settings/notifications";
const fail = (e: unknown) => ({ success: false as const, message: e instanceof Error ? e.message : "Something went wrong" });

// ── Preferences ──
export async function getNotificationPrefs() {
  try {
    const { prefs } = await api<{ prefs: NotificationPrefs }>("/users/me/notification-prefs", { auth: "required" });
    return { success: true as const, data: prefs };
  } catch (e) { return fail(e); }
}

export async function saveNotificationPrefs(prefs: Partial<NotificationPrefs>) {
  try {
    const out = await api<{ prefs: NotificationPrefs }>("/users/me/notification-prefs", { method: "PUT", body: { prefs }, auth: "required" });
    revalidatePath(PAGE);
    return { success: true as const, data: out.prefs };
  } catch (e) { return fail(e); }
}

// ── Notification centre ──
export async function listNotifications(filter: { category?: NotificationCategory; unread?: boolean } = {}, page = 1) {
  try {
    const data = await api<NotificationPage>("/notifications", {
      query: { page, limit: 20, category: filter.category, unread: filter.unread ? "true" : undefined }, auth: "required",
    });
    return { success: true as const, data };
  } catch (e) { return fail(e); }
}

export async function getUnreadNotificationCount() {
  try {
    const { unreadCount } = await api<{ unreadCount: number }>("/notifications/unread-count", { auth: "required" });
    return unreadCount;
  } catch { return 0; } // signed out or offline: no badge
}

export async function markNotification(id: string, read: boolean) {
  try { await api(`/notifications/${encodeURIComponent(id)}/${read ? "read" : "unread"}`, { method: "POST", auth: "required" }); return { success: true as const }; }
  catch (e) { return fail(e); }
}

export async function markAllNotificationsRead(category?: NotificationCategory) {
  try { await api("/notifications/read-all", { method: "POST", body: { category }, auth: "required" }); return { success: true as const }; }
  catch (e) { return fail(e); }
}

export async function deleteNotification(id: string) {
  try { await api(`/notifications/${encodeURIComponent(id)}`, { method: "DELETE", auth: "required" }); return { success: true as const }; }
  catch (e) { return fail(e); }
}

/** Remove every notification that has been read. */
export async function clearReadNotifications() {
  try { await api("/notifications", { method: "DELETE", auth: "required" }); return { success: true as const }; }
  catch (e) { return fail(e); }
}
