import { NotificationType } from "@/sections/dashboard/formSchemas";
import Notifications from "@/sections/dashboard/notifications";
import { Metadata } from "next";
import { getNotifications } from "@/actions/notifications";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Settings - Alerts & Notification",
    description: "Manage all your activities here",
  };
  

export default async function Page () {
    const notify = (await getNotifications()).data as NotificationType
    return <Notifications title="alerts & notifications" notify={notify}/>
}