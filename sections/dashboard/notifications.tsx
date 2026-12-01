"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import {
  Bell, BellOff, CalendarCheck, Check, CheckCheck, CreditCard, Mail, MessageSquare, Smartphone, Star, Trash2, UserRound, Wrench, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  clearReadNotifications, deleteNotification, listNotifications, markAllNotificationsRead, markNotification, saveNotificationPrefs,
  type NotificationCategory, type NotificationItem, type NotificationPage, type NotificationPrefs,
} from "@/actions/notifications";

const CATEGORY: Record<NotificationCategory, { label: string; icon: LucideIcon; tone: string }> = {
  payments: { label: "Payments", icon: CreditCard, tone: "bg-emerald-50 text-emerald-600" },
  bookings: { label: "Bookings", icon: CalendarCheck, tone: "bg-blue-50 text-primary" },
  maintenance: { label: "Maintenance", icon: Wrench, tone: "bg-amber-50 text-amber-600" },
  messages: { label: "Messages", icon: MessageSquare, tone: "bg-violet-50 text-violet-600" },
  reviews: { label: "Reviews", icon: Star, tone: "bg-yellow-50 text-yellow-600" },
  account: { label: "Account", icon: UserRound, tone: "bg-slate-100 text-slate-600" },
};

/** Where a notification opens on the website; anything else lives in the app. */
function linkFor(n: NotificationItem): string | null {
  const d = (n.data ?? {}) as Record<string, string>;
  if (d.conversationId) return `/dashboard/engagement/message/${d.conversationId}`;
  if (d.planId) return "/dashboard/engagement/rentkeepa";
  if (d.reviewId) return "/dashboard/engagement/reviews";
  if (d.propertyId) return `/property/${d.propertyId}`;
  if (d.paymentId) return `/dashboard/engagement/transactions/${d.paymentId}`;
  if (n.category === "payments") return "/dashboard/engagement/transactions";
  if (n.type.startsWith("verification")) return "/dashboard/account/verification";
  return null;
}

export default function NotificationCenter({ initial, prefs, tab }: { initial: NotificationPage | null; prefs: NotificationPrefs | null; tab: "inbox" | "settings" }) {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">Notifications</h1>
        <p className="text-xs text-muted-foreground">The same notifications and settings as the RentCreeb app.</p>
      </div>
      <nav className="flex gap-1 rounded-xl border bg-white p-1 text-xs font-medium" aria-label="Notifications">
        {(["inbox", "settings"] as const).map((t) => (
          <Link key={t} href={t === "inbox" ? "?" : "?tab=settings"} replace aria-current={tab === t ? "page" : undefined}
            className={cn("flex-1 rounded-lg px-3 py-2 text-center capitalize transition-colors", tab === t ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50")}>
            {t === "inbox" ? `Inbox${initial?.unreadCount ? ` (${initial.unreadCount})` : ""}` : "Settings"}
          </Link>
        ))}
      </nav>
      {tab === "inbox"
        ? (initial ? <Inbox initial={initial} /> : <Failed />)
        : (prefs ? <Settings initial={prefs} /> : <Failed />)}
    </div>
  );
}

const Failed = () => <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">We could not load your notifications. Please refresh the page.</p>;

// ───────────────────────── Inbox ─────────────────────────
type Filter = "all" | "unread" | NotificationCategory;

function Inbox({ initial }: { initial: NotificationPage }) {
  const router = useRouter();
  const { setAlert } = useAlert();
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState(initial.notifications);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [counts, setCounts] = useState({ unread: initial.unreadCount, by: initial.unreadByCategory });
  const [pending, start] = useTransition();

  const query = (f: Filter) => (f === "all" ? {} : f === "unread" ? { unread: true } : { category: f });
  const load = (f: Filter, p = 1) => start(async () => {
    const res = await listNotifications(query(f), p);
    if (!res.success) return void setAlert(res.message, "error");
    setItems((cur) => (p === 1 ? res.data.notifications : [...cur, ...res.data.notifications]));
    setPage(p); setHasMore(res.data.hasMore);
    setCounts({ unread: res.data.unreadCount, by: res.data.unreadByCategory });
  });
  const choose = (f: Filter) => { setFilter(f); load(f); };

  const setRead = async (n: NotificationItem, read: boolean) => {
    setItems((x) => x.map((y) => (y.id === n.id ? { ...y, read_at: read ? new Date().toISOString() : null } : y)));
    setCounts((c) => ({ unread: Math.max(0, c.unread + (read ? -1 : 1)), by: { ...c.by, [n.category]: Math.max(0, (c.by[n.category] ?? 0) + (read ? -1 : 1)) } }));
    const r = await markNotification(n.id, read);
    if (!r.success) setAlert(r.message, "error");
  };
  const remove = async (n: NotificationItem) => {
    setItems((x) => x.filter((y) => y.id !== n.id));
    if (!n.read_at) setCounts((c) => ({ unread: Math.max(0, c.unread - 1), by: { ...c.by, [n.category]: Math.max(0, (c.by[n.category] ?? 0) - 1) } }));
    const r = await deleteNotification(n.id);
    if (!r.success) setAlert(r.message, "error");
  };
  const open = (n: NotificationItem) => {
    if (!n.read_at) void setRead(n, true);
    const href = linkFor(n);
    if (href) router.push(href);
  };
  const readAll = () => start(async () => {
    const r = await markAllNotificationsRead(filter !== "all" && filter !== "unread" ? filter : undefined);
    if (!r.success) return void setAlert(r.message, "error");
    load(filter);
  });
  const clearRead = () => start(async () => {
    const r = await clearReadNotifications();
    if (!r.success) return void setAlert(r.message, "error");
    setAlert("Read notifications cleared", "success");
    load(filter);
  });

  const groups = useMemo(() => {
    const g = new Map<string, NotificationItem[]>();
    for (const n of items) {
      const d = dayjs(n.created_at);
      const key = d.isSame(dayjs(), "day") ? "Today" : d.isSame(dayjs().subtract(1, "day"), "day") ? "Yesterday" : d.isAfter(dayjs().subtract(7, "day")) ? "This week" : "Earlier";
      g.set(key, [...(g.get(key) ?? []), n]);
    }
    return [...g.entries()];
  }, [items]);

  const tabs: [Filter, string, number][] = [
    ["all", "All", 0], ["unread", "Unread", counts.unread],
    ...(Object.keys(CATEGORY) as NotificationCategory[]).map((c): [Filter, string, number] => [c, CATEGORY[c].label, counts.by?.[c] ?? 0]),
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {tabs.map(([k, l, n]) => (
          <button key={k} type="button" onClick={() => choose(k)} aria-pressed={filter === k}
            className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors", filter === k ? "border-primary bg-primary text-white" : "bg-white text-slate-600 hover:border-primary")}>
            {l}{n > 0 && <span className={cn("rounded-full px-1.5 text-[10px]", filter === k ? "bg-white/20" : "bg-primary/10 text-primary")}>{n}</span>}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" className="h-8 text-[11px]" disabled={pending || counts.unread === 0} onClick={readAll}><CheckCheck className="mr-1 size-3.5" /> Mark all as read</Button>
        <Button variant="ghost" className="h-8 text-[11px]" disabled={pending} onClick={clearRead}><Trash2 className="mr-1 size-3.5" /> Clear read</Button>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-white">
        {items.length ? groups.map(([label, list]) => (
          <div key={label}>
            <p className="border-b bg-slate-50 px-4 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
            <ul className="divide-y">
              {list.map((n) => {
                const c = CATEGORY[n.category] ?? CATEGORY.account;
                const href = linkFor(n);
                return (
                  <li key={n.id} className={cn("group flex items-start gap-3 p-4", !n.read_at && "bg-primary/[0.03]")}>
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", c.tone)}><c.icon className="size-4" /></span>
                    <button type="button" onClick={() => open(n)} className="min-w-0 flex-1 text-left">
                      <span className="flex items-center gap-2">
                        <span className={cn("truncate text-xs", n.read_at ? "font-medium text-slate-700" : "font-semibold text-slate-900")}>{n.title}</span>
                        {!n.read_at && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">{n.body}</span>
                      <span className="mt-1 block text-[10px] text-slate-400">{dayjs(n.created_at).format("D MMM, h:mm A")}{href ? "" : " · Open in the RentCreeb app for details"}</span>
                    </button>
                    <span className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                      <button type="button" onClick={() => setRead(n, !n.read_at)} title={n.read_at ? "Mark as unread" : "Mark as read"} aria-label={n.read_at ? "Mark as unread" : "Mark as read"} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                        {n.read_at ? <Bell className="size-3.5" /> : <Check className="size-3.5" />}
                      </button>
                      <button type="button" onClick={() => remove(n)} title="Delete" aria-label="Delete notification" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-3.5" /></button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )) : (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <BellOff className="size-6 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700">{filter === "unread" ? "You're all caught up" : "No notifications here"}</p>
            <p className="text-[11px] text-muted-foreground">Bookings, payments, messages and updates will show up here.</p>
          </div>
        )}
      </div>
      {hasMore && <Button variant="outline" className="h-9 self-center text-[11px]" loading={pending} onClick={() => load(filter, page + 1)}>Load more</Button>}
    </section>
  );
}

// ───────────────────────── Settings (same groups as the app) ─────────────────────────
const GROUPS: { title: string; rows: [keyof NotificationPrefs, string][] }[] = [
  { title: "Bookings & inspections", rows: [["inspection_confirmations", "Inspection confirmations"], ["booking_reminders", "Booking reminders"], ["cancellations", "Cancellations"]] },
  { title: "Payments & transactions", rows: [["payment_confirmations", "Payment confirmations"], ["rentsave_deductions", "RentKeepa reminders & progress"], ["escrow_updates", "Protected payment updates"], ["refund_status", "Refund status"]] },
  { title: "Maintenance", rows: [["ticket_status", "Ticket status updates"], ["artisan_assigned", "Artisan assigned"], ["repair_completed", "Repair completed"]] },
  { title: "Messages", rows: [["new_messages", "New messages"], ["message_reminders", "Message reminders"]] },
  { title: "Reviews & ratings", rows: [["new_review", "New review received"], ["review_reminders", "Review reminders"]] },
  { title: "System & promotions", rows: [["platform_updates", "Platform updates"], ["tips", "Tips & recommendations"], ["promotions", "Promotional offers"]] },
];

function Switch({ on, onChange, disabled, label }: { on: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange?.(!on)}
      className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50", on ? "bg-primary" : "bg-slate-300")}>
      <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform", on ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

function Settings({ initial }: { initial: NotificationPrefs }) {
  const { setAlert } = useAlert();
  const [saved, setSaved] = useState(initial);
  const [prefs, setPrefs] = useState(initial);
  const [pending, start] = useTransition();
  const muted = !prefs.all;
  const { user } = useAuth();
  const hasEmail = !!user?.email;
  const phoneOk = !!(user as any)?.phoneVerified;
  const dirty = (Object.keys(prefs) as (keyof NotificationPrefs)[]).some((k) => prefs[k] !== saved[k]);
  const flip = (k: keyof NotificationPrefs) => (v: boolean) => setPrefs((p) => ({ ...p, [k]: v }));
  const save = () => start(async () => {
    const r = await saveNotificationPrefs(prefs);
    if (!r.success) return void setAlert(r.message, "error");
    setSaved(r.data); setPrefs(r.data);
    setAlert("Preferences saved", "success");
  });

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-xs font-semibold text-slate-800">All notifications</p><p className="text-[11px] text-muted-foreground">Turn off to mute everything. Your inbox still keeps a copy.</p></div>
          <Switch on={prefs.all} onChange={flip("all")} label="All notifications" />
        </div>
        {muted && <p className="flex items-center gap-1.5 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-800"><BellOff className="size-3.5" /> All notifications are muted</p>}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {GROUPS.map((g) => (
          <div key={g.title} className={cn("rounded-2xl border bg-white p-5", muted && "opacity-60")}>
            <p className="mb-2 text-xs font-semibold text-slate-800">{g.title}</p>
            <ul className="divide-y">
              {g.rows.map(([k, l]) => (
                <li key={k} className="flex items-center justify-between gap-3 py-2.5 text-[11px] text-slate-700">
                  {l}<Switch on={!muted && prefs[k]} onChange={muted ? undefined : flip(k)} disabled={muted} label={l} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border bg-white p-5">
        <p className="mb-2 text-xs font-semibold text-slate-800">How we notify you</p>
        <ul className="divide-y">
          <li className="flex items-center justify-between gap-3 py-2.5">
            <span className="flex items-center gap-2 text-[11px] text-slate-700"><Smartphone className="size-4 text-slate-500" /><span>Push notifications<span className="block text-[10px] text-muted-foreground">Sent to the RentCreeb app on your phone</span></span></span>
            <Switch on={!muted && prefs.channel_push} onChange={muted ? undefined : flip("channel_push")} disabled={muted} label="Push notifications" />
          </li>
          <li className="flex items-center justify-between gap-3 py-2.5">
            <span className="flex items-center gap-2 text-[11px] text-slate-700"><Mail className="size-4 text-slate-500" /><span>Email alerts<span className="block text-[10px] text-muted-foreground">{hasEmail ? `To ${user!.email} · everything except chat messages` : "Add an email address to get email alerts"}</span></span></span>
            <Switch on={!muted && hasEmail && prefs.channel_email} onChange={muted || !hasEmail ? undefined : flip("channel_email")} disabled={muted || !hasEmail} label="Email alerts" />
          </li>
          <li className="flex items-center justify-between gap-3 py-2.5">
            <span className="flex items-center gap-2 text-[11px] text-slate-700"><MessageSquare className="size-4 text-slate-500" /><span>SMS alerts<span className="block text-[10px] text-muted-foreground">{phoneOk ? "Important alerts only: payments, bookings, rent reminders and security" : "Verify your phone number in the RentCreeb app to get SMS alerts"}</span></span></span>
            <Switch on={!muted && phoneOk && prefs.channel_sms} onChange={muted || !phoneOk ? undefined : flip("channel_sms")} disabled={muted || !phoneOk} label="SMS alerts" />
          </li>
        </ul>
      </div>

      <div className="sticky bottom-3 flex items-center gap-3 rounded-2xl border bg-white/95 p-3 backdrop-blur">
        <Button className="h-10 text-xs" disabled={!dirty} loading={pending} onClick={save}>Save preferences</Button>
        {dirty ? <Button variant="ghost" className="h-10 text-xs" onClick={() => setPrefs(saved)}>Discard</Button> : <span className="text-[11px] text-muted-foreground">All changes saved</span>}
      </div>
    </section>
  );
}
