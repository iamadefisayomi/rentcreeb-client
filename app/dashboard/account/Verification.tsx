import Link from "next/link";
import { BadgeCheck, Check, Clock, ShieldAlert } from "lucide-react";
import Routes from "@/Routes";
import { cn } from "@/lib/utils";

const VERIFY = Routes.dashboard["account management"].verification;

/** Identity status on the profile page; the checks themselves live on the verification page. */
export function VerificationSummary({ verified, inReview }: { verified: boolean; inReview: boolean }) {
  const tone = verified ? "border-emerald-200 bg-emerald-50" : inReview ? "border-blue-200 bg-blue-50" : "border-amber-200 bg-amber-50";
  return (
    <section className={cn("flex flex-wrap items-center gap-3 rounded-2xl border p-4", tone)}>
      <span className={cn("flex size-10 items-center justify-center rounded-full", verified ? "bg-emerald-600" : inReview ? "bg-primary" : "bg-amber-500")}>
        {verified ? <BadgeCheck className="size-5 text-white" /> : inReview ? <Clock className="size-5 text-white" /> : <ShieldAlert className="size-5 text-white" />}
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-xs font-semibold text-slate-800">{verified ? "Identity verified" : inReview ? "Verification in review" : "Verify your identity"}</h2>
        <p className="text-[11px] text-slate-600">
          {verified ? "Verified with your NIN. You have full access on the website and in the app."
            : inReview ? "Our team is reviewing your details and will confirm by email."
            : "Verify with your NIN to book inspections, list properties, use RentKeepa and earn a verified badge."}
        </p>
      </div>
      {!verified && !inReview && <Link href={VERIFY} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-[11px] font-medium text-white hover:bg-primary/90">Verify now</Link>}
    </section>
  );
}

export type StrengthItem = { label: string; done: boolean; href?: string };

/** Profile strength: only things we actually know about the account (no invented scores). */
export function ProfileStrength({ items }: { items: StrengthItem[] }) {
  const done = items.filter((i) => i.done).length;
  const pct = Math.round((done / items.length) * 100);
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold text-slate-800">Profile strength</h2>
          <p className="text-[11px] text-muted-foreground">Complete profiles get more replies from agents, landlords and tenants.</p>
        </div>
        <span className="text-lg font-semibold text-primary">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-[11px]">
            <span className={cn("flex size-5 items-center justify-center rounded-full", i.done ? "bg-emerald-500 text-white" : "border border-slate-300 text-transparent")}><Check className="size-3" /></span>
            {i.done || !i.href ? <span className={cn(i.done ? "text-slate-700" : "text-slate-500")}>{i.label}</span>
              : <Link href={i.href} className="font-medium text-primary hover:underline">{i.label}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The same checklist, shared by the profile page and the dashboard overview. */
export function strengthItems(user: any, verified: boolean): StrengthItem[] {
  const profile = Routes.dashboard["account management"]["account information"];
  return [
    { label: "Verify your identity (NIN)", done: verified, href: VERIFY },
    { label: "Confirm your email", done: !!user?.emailVerified, href: profile },
    { label: "Confirm your phone number", done: !!user?.phoneVerified, href: profile },
    { label: "Add a profile photo", done: !!user?.image, href: profile },
    { label: "Add your phone number", done: !!user?.phone, href: profile },
    { label: "Complete your details (gender, username)", done: !!(user?.gender && user?.username), href: profile },
  ];
}
