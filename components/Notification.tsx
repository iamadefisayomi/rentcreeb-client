"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { Bell, BellOff } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { getUnreadNotificationCount, listNotifications, markAllNotificationsRead, type NotificationItem } from "@/actions/notifications";

const PAGE = "/dashboard/settings/notifications";

/** Header bell: unread badge and the latest notifications (same inbox as the app). */
export default function Notification() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[] | null>(null);

  const refreshCount = useCallback(() => { if (user) getUnreadNotificationCount().then(setCount); }, [user]);
  useEffect(() => {
    refreshCount();
    if (!user) return;
    const t = setInterval(refreshCount, 60_000);
    return () => clearInterval(t);
  }, [user, refreshCount]);

  const onOpen = async (open: boolean) => {
    if (!open || !user) return;
    const res = await listNotifications({}, 1);
    if (res.success) { setItems(res.data.notifications.slice(0, 5)); setCount(res.data.unreadCount); }
  };
  const readAll = async () => {
    await markAllNotificationsRead();
    setCount(0);
    setItems((x) => x?.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })) ?? null);
  };

  const bell = (
    <span className="relative inline-flex">
      <Bell className="w-5 text-muted-foreground" />
      {count > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-semibold text-white">{count > 99 ? "99+" : count}</span>}
    </span>
  );
  if (!user) return <Link href={PAGE} aria-label="Notifications">{bell}</Link>;

  return (
    <Popover onOpenChange={onOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={count ? `Notifications, ${count} unread` : "Notifications"}>{bell}</button>
      </PopoverTrigger>
      <PopoverContent className="mr-5 flex w-[360px] flex-col p-0" sideOffset={15}>
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-xs font-semibold text-slate-800">Notifications</p>
          {count > 0 && <button type="button" onClick={readAll} className="text-[11px] font-medium text-primary hover:underline">Mark all as read</button>}
        </div>
        {items === null ? (
          <p className="px-4 py-6 text-center text-[11px] text-muted-foreground">Loading…</p>
        ) : items.length ? (
          <ul className="max-h-[360px] divide-y overflow-y-auto">
            {items.map((n) => (
              <li key={n.id} className={cn("px-4 py-3", !n.read_at && "bg-primary/[0.04]")}>
                <p className={cn("text-xs", n.read_at ? "text-slate-700" : "font-semibold text-slate-900")}>{n.title}</p>
                <p className="line-clamp-2 text-[11px] text-muted-foreground">{n.body}</p>
                <p className="mt-0.5 text-[10px] text-slate-400">{dayjs(n.created_at).format("D MMM, h:mm A")}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center"><BellOff className="size-5 text-slate-300" /><p className="text-[11px] text-muted-foreground">You have no notifications right now.</p></div>
        )}
        <Link href={PAGE} className="border-t px-4 py-2.5 text-center text-[11px] font-medium text-primary hover:bg-slate-50">See all notifications</Link>
      </PopoverContent>
    </Popover>
  );
}
