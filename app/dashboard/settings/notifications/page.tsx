import { Metadata } from "next";
import NotificationCenter from "@/sections/dashboard/notifications";
import { getNotificationPrefs, listNotifications } from "@/actions/notifications";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notifications", description: "Your notifications and notification settings" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const [list, prefs] = await Promise.all([listNotifications(), getNotificationPrefs()]);
  return (
    <NotificationCenter
      tab={tab === "settings" ? "settings" : "inbox"}
      initial={list.success ? list.data : null}
      prefs={prefs.success ? prefs.data : null}
    />
  );
}
