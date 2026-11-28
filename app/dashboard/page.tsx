import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight, BadgeCheck, Building2, CreditCard, Heart, MessageSquare, PiggyBank, Receipt, Search, ShieldAlert, Star, Wallet, type LucideIcon,
} from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import { getVerification } from "@/actions/verification";
import { getRentKeepa } from "@/actions/rentkeepa";
import { getUserFavourites } from "@/actions/favourites";
import { getTransactions, type Transaction } from "@/actions/transactions";
import { getUnreadMessagesGrouped } from "@/actions/chat";
import { getCurrentUserProperties } from "@/actions/properties";
import { getCurrentUserSubscription } from "@/actions/subscription";
import { getDashboardReviews } from "@/actions/reviews";
import { ProfileStrength, strengthItems } from "./account/Verification";
import Routes from "@/Routes";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard", description: "Your RentCreeb overview" };

const R = Routes.dashboard;
const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
const settle = async <T,>(p: Promise<T>): Promise<T | null> => p.catch(() => null);

export default async function DashboardHome() {
  const { data: user } = await getCurrentUser();
  if (!user) redirect(Routes.login);
  const isAgent = user.accountType === "agent";

  // Everything in parallel; a section that fails just hides itself.
  const [verification, tx, unread, renterData, agentData] = await Promise.all([
    settle(getVerification()),
    settle(getTransactions()),
    settle(getUnreadMessagesGrouped()),
    isAgent ? Promise.resolve(null) : Promise.all([settle(getRentKeepa()), settle(getUserFavourites())]),
    isAgent ? Promise.all([settle(getCurrentUserProperties()), settle(getCurrentUserSubscription()), settle(getDashboardReviews())]) : Promise.resolve(null),
  ]);

  const verified = !!user.ninVerified || !!(verification?.success && verification.data.ninVerified);
  const inReview = !!(verification?.success && verification.data.inReview);
  const transactions: Transaction[] = (tx && tx.success ? tx.data : []) ?? [];
  const unreadCount = (unread ?? []).reduce((t: number, u: any) => t + Number(u.count ?? 0), 0);
  const since = Date.now() - 30 * 86_400_000;
  const spent30 = transactions.filter((t) => t.status === "success" && +new Date(t.date) >= since).reduce((s, t) => s + t.amount, 0);
  const first = (user.name || "").split(/\s+/)[0] || "there";

  return (
    <div className="flex w-full flex-col gap-4">
      <section className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold text-slate-800">Welcome back, {first}</h1>
        <p className="text-xs text-muted-foreground">{isAgent ? "Here is how your listings and business are doing." : "Here is what is happening with your renting."}</p>
      </section>

      {!verified && (
        <section className={cn("flex flex-wrap items-center gap-3 rounded-2xl border p-4", inReview ? "border-blue-200 bg-blue-50" : "border-amber-200 bg-amber-50")}>
          <ShieldAlert className={cn("size-5", inReview ? "text-primary" : "text-amber-600")} />
          <p className="min-w-0 flex-1 text-xs text-slate-700">
            {inReview ? "Your identity verification is being reviewed. We'll confirm by email." : isAgent ? "Verify your identity to publish listings and get a verified badge." : "Verify your identity to book inspections, use RentKeepa and get a verified badge."}
          </p>
          {!inReview && <Link href={R["account management"].verification} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-[11px] font-medium text-white hover:bg-primary/90">Verify now</Link>}
        </section>
      )}

      {isAgent ? <AgentStats data={agentData as any} unread={unreadCount} /> : <RenterStats data={renterData as any} unread={unreadCount} spent30={spent30} />}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          {isAgent ? <AgentListings data={agentData as any} /> : <RentKeepaCard data={renterData as any} />}
          <RecentTransactions items={transactions.slice(0, 5)} />
        </div>
        <div className="flex flex-col gap-4">
          <QuickActions isAgent={isAgent} />
          <ProfileStrength items={strengthItems(user, verified)} />
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, href, tone = "text-primary bg-primary/10" }: { icon: LucideIcon; label: string; value: string; href: string; tone?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl border bg-white p-4 transition-shadow hover:shadow-sm">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tone)}><Icon className="size-5" /></span>
      <span className="min-w-0"><span className="block truncate text-base font-semibold text-slate-800">{value}</span><span className="text-[11px] text-muted-foreground">{label}</span></span>
    </Link>
  );
}

function RenterStats({ data, unread, spent30 }: { data: [any, any] | null; unread: number; spent30: number }) {
  const [rk, favs] = data ?? [null, null];
  const plan = rk?.success ? rk.data.plan : null;
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat icon={PiggyBank} label="RentKeepa saved" value={plan ? naira(plan.insights.savedKobo / 100) : "Not started"} href={R.engagement.rentkeepa} tone="text-emerald-600 bg-emerald-50" />
      <Stat icon={Heart} label="Saved homes" value={String(favs?.data?.length ?? 0)} href={R.engagement.favourites} tone="text-rose-600 bg-rose-50" />
      <Stat icon={MessageSquare} label="Unread messages" value={String(unread)} href={R.engagement.message} />
      <Stat icon={Receipt} label="Paid in last 30 days" value={naira(spent30)} href={R.engagement.transactions} tone="text-slate-700 bg-slate-100" />
    </section>
  );
}

function AgentStats({ data, unread }: { data: [any, any, any] | null; unread: number }) {
  const [props, sub, reviews] = data ?? [null, null, null];
  const list: any[] = props?.success ? props.data : [];
  const live = list.filter((p) => ["approved", "rented"].includes(p.backendStatus)).length;
  const rv: any[] = reviews?.success ? reviews.data : [];
  const avg = rv.length ? (rv.reduce((t, r) => t + Number(r.rating || 0), 0) / rv.length).toFixed(1) : null;
  const plan = sub?.success ? sub.data : null;
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat icon={Building2} label={`Live of ${list.length} listing${list.length === 1 ? "" : "s"}`} value={String(live)} href={R["professional tools"]["my properties"]} />
      <Stat icon={CreditCard} label="Your plan" value={plan ? (plan.status === "active" ? plan.plan.name : "Expired") : "No plan"} href={R["professional tools"]["my plan"]} tone={plan?.status === "active" ? "text-emerald-600 bg-emerald-50" : "text-amber-600 bg-amber-50"} />
      <Stat icon={Star} label={avg ? `${rv.length} review${rv.length === 1 ? "" : "s"}` : "Reviews"} value={avg ? `${avg} ★` : String(rv.length)} href={R.engagement.reviews} tone="text-amber-600 bg-amber-50" />
      <Stat icon={MessageSquare} label="Unread messages" value={String(unread)} href={R.engagement.message} />
    </section>
  );
}

const READINESS: Record<string, [string, string]> = {
  completed: ["Target reached", "bg-emerald-50 text-emerald-700"], ahead: ["Ahead of plan", "bg-emerald-50 text-emerald-700"], on_track: ["On track", "bg-blue-50 text-primary"],
  behind: ["Behind plan", "bg-amber-50 text-amber-700"], overdue: ["Rent date reached", "bg-red-50 text-red-700"], no_deadline: ["No rent date", "bg-slate-100 text-slate-600"],
};

function RentKeepaCard({ data }: { data: [any, any] | null }) {
  const rk = data?.[0];
  const plan = rk?.success ? rk.data.plan : null;
  if (!plan) {
    return (
      <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-br from-blue-950 to-slate-950 p-5 text-white">
        <PiggyBank className="size-8 text-primary" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">Get ready for your next rent with RentKeepa</h2>
          <p className="text-[11px] text-slate-300">Set a rent goal and we will work out how much to save daily, weekly or monthly.</p>
        </div>
        <Link href={R.engagement.rentkeepa} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-[11px] font-medium hover:bg-primary/90">Create a rent goal</Link>
      </section>
    );
  }
  const i = plan.insights;
  const [label, cls] = READINESS[i.status] ?? READINESS.on_track;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><PiggyBank className="size-4 text-primary" /> RentKeepa · {plan.name}</h2>
        <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-medium", cls)}>{plan.status === "paused" ? "Paused" : label}</span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div><p className="text-xl font-semibold text-slate-900">{naira(i.savedKobo / 100)}</p><p className="text-[11px] text-muted-foreground">of {naira(i.targetKobo / 100)} target</p></div>
        {i.daysRemaining != null && <p className="text-right text-[11px] text-muted-foreground"><span className="block text-sm font-semibold text-slate-800">{i.daysRemaining}</span>days to rent</p>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={cn("h-full rounded-full", i.status === "behind" || i.status === "overdue" ? "bg-amber-500" : "bg-primary")} style={{ width: `${i.progressPercent}%` }} /></div>
      {i.message && <p className="text-[11px] text-slate-600">{i.message}</p>}
      <Link href={R.engagement.rentkeepa} className="inline-flex items-center gap-1 self-start text-[11px] font-medium text-primary hover:underline">Open RentKeepa <ArrowRight className="size-3" /></Link>
    </section>
  );
}

function AgentListings({ data }: { data: [any, any, any] | null }) {
  const props = data?.[0];
  const list: any[] = props?.success ? props.data : [];
  const groups: [string, (p: any) => boolean, string][] = [
    ["Live", (p) => ["approved", "rented"].includes(p.backendStatus), "bg-emerald-500"],
    ["In review", (p) => ["pending", "pending_review", "submitted"].includes(p.backendStatus), "bg-blue-500"],
    ["Needs attention", (p) => ["rejected", "changes_requested"].includes(p.backendStatus), "bg-amber-500"],
    ["Paused / other", (p) => !["approved", "rented", "pending", "pending_review", "submitted", "rejected", "changes_requested"].includes(p.backendStatus), "bg-slate-300"],
  ];
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Building2 className="size-4 text-primary" /> Your listings</h2>
        <Link href={R["professional tools"]["my properties"]} className="text-[11px] font-medium text-primary hover:underline">Manage</Link>
      </div>
      {list.length ? (
        <>
          <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
            {groups.map(([l, f, c]) => { const n = list.filter(f).length; return n ? <div key={l} className={c} style={{ width: `${(n / list.length) * 100}%` }} /> : null; })}
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {groups.map(([l, f, c]) => (
              <li key={l} className="flex items-center gap-2 text-[11px] text-slate-600"><span className={cn("size-2 rounded-full", c)} />{l}<b className="ml-auto text-slate-800">{list.filter(f).length}</b></li>
            ))}
          </ul>
        </>
      ) : <p className="text-xs text-muted-foreground">No listings yet. Add your first property in the RentCreeb app.</p>}
    </section>
  );
}

const TX_TONE: Record<string, string> = { success: "text-emerald-600", pending: "text-amber-600", failed: "text-red-600" };

function RecentTransactions({ items }: { items: Transaction[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Wallet className="size-4 text-primary" /> Recent transactions</h2>
        <Link href={R.engagement.transactions} className="text-[11px] font-medium text-primary hover:underline">See all</Link>
      </div>
      {items.length ? (
        <ul className="divide-y">
          {items.map((t) => (
            <li key={t.id}>
              <Link href={`${R.engagement.transactions}/${t.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50">
                <span className="min-w-0"><span className="block truncate text-xs font-medium text-slate-800">{t.title}</span><span className="text-[11px] text-muted-foreground">{new Date(t.date).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}{t.subtitle ? ` · ${t.subtitle}` : ""}</span></span>
                <span className="text-right"><span className="block text-xs font-semibold text-slate-800">{naira(t.amount)}</span><span className={cn("text-[10px] capitalize", TX_TONE[t.status] ?? "text-muted-foreground")}>{t.status}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-xs text-muted-foreground">No payments yet.</p>}
    </section>
  );
}

function QuickActions({ isAgent }: { isAgent: boolean }) {
  const actions: [LucideIcon, string, string][] = isAgent
    ? [[Building2, "Manage listings", R["professional tools"]["my properties"]], [CreditCard, "View my plan", R["professional tools"]["my plan"]], [Star, "Reply to reviews", R.engagement.reviews], [MessageSquare, "Messages", R.engagement.message]]
    : [[Search, "Find a home", Routes.rent], [PiggyBank, "RentKeepa", R.engagement.rentkeepa], [Heart, "Saved homes", R.engagement.favourites], [MessageSquare, "Messages", R.engagement.message]];
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
      <h2 className="text-xs font-semibold text-slate-800">Quick actions</h2>
      <div className="grid grid-cols-2 gap-2">
        {actions.map(([Icon, l, href]) => (
          <Link key={l} href={href} className="flex flex-col items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-700 transition-colors hover:bg-primary/10 hover:text-primary">
            <Icon className="size-4" />{l}
          </Link>
        ))}
      </div>
      <Link href={R["account management"].verification} className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary"><BadgeCheck className="size-3.5" /> Identity verification</Link>
    </section>
  );
}
