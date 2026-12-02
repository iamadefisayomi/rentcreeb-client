"use client";

import { ReactNode, Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Loader2, LogOut, ShieldAlert } from "lucide-react";
import BaseLayout from "@/sections/layout";
import Routes from "@/Routes";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { activeItem, navFor } from "@/sections/dashboard/nav";

/** Pages that lay out their own cards (no outer white box). */
const FULL_WIDTH = [
  "/dashboard", "/dashboard/account", "/dashboard/account/verification", "/dashboard/account/password", "/dashboard/account/socials",
  "/dashboard/engagement/rentkeepa", "/dashboard/engagement/transactions", "/dashboard/settings/notifications",
  "/dashboard/tools/details", "/dashboard/tools/plan", "/dashboard/engagement/reviews", "/dashboard/tools/properties", "/dashboard/tools/add-new", "/dashboard/engagement/stays", "/dashboard/tools/shortlets", "/dashboard/tools/promotions", "/dashboard/account/roles", "/dashboard/tools/team", "/dashboard/engagement/refer", "/dashboard/engagement/jobs",
];
const isFullWidth = (p: string) => FULL_WIDTH.includes(p) || p.startsWith("/dashboard/engagement/transactions/") || p.startsWith("/dashboard/tools/properties/edit/");

const ROLE_LABEL: Record<string, string> = { tenant: "Renter", agent: "Agent", landlord: "Landlord", estate_manager: "Estate manager", admin: "RentCreeb staff" };

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logOut } = useAuth();
  const pathname = usePathname();
  const groups = navFor(user?.accountType, (user as any)?.backendRole);
  const current = activeItem(pathname, groups);
  const fullWidth = isFullWidth(pathname);
  const verified = !!(user as any)?.ninVerified;
  const role = ROLE_LABEL[(user as any)?.backendRole] ?? (user?.accountType === "agent" ? "Agent" : user?.accountType === "renter" ? "Renter" : null);

  return (
    <BaseLayout>
      <div className="min-h-screen w-full bg-slate-50 py-6 md:py-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-3 md:px-4">
          {/* Account header */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-white p-4">
            <Avatar className="size-12 border-2">
              <AvatarImage className="size-full rounded-full object-cover" src={user?.image || ""} />
              <AvatarFallback className="text-sm uppercase">{(user?.name || user?.email || "RC").slice(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-sm font-semibold capitalize text-slate-800">{user?.name || user?.email || "Your account"}</h1>
                {role && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{role}</span>}
                {user && (verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700"><BadgeCheck className="size-3" /> Verified</span>
                ) : (
                  <Link href={Routes.dashboard["account management"].verification} className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 hover:bg-amber-100">
                    <ShieldAlert className="size-3" /> Verify identity
                  </Link>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">{current ? current.label : "Manage your account and activity"}</p>
            </div>
          </div>

          <div className="flex w-full items-start gap-5">
            {/* Sidebar (desktop; the mobile menu in the site header uses the same items) */}
            <nav aria-label="Dashboard" className="sticky top-24 hidden w-56 shrink-0 flex-col gap-4 rounded-2xl border bg-white p-3 md:flex">
              {groups.map((g) => (
                <div key={g.title} className="flex flex-col gap-0.5">
                  <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{g.title}</p>
                  {g.items.map((i) => {
                    const on = current?.href === i.href;
                    return (
                      <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
                        className={cn("flex items-center gap-2.5 rounded-lg px-2 py-2 text-[11px] font-medium transition-colors", on ? "bg-primary/10 text-primary" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900")}>
                        <i.icon className="size-4" />{i.label}
                      </Link>
                    );
                  })}
                </div>
              ))}
              <button type="button" onClick={logOut} className="mt-1 flex items-center gap-2.5 rounded-lg border-t px-2 pb-1 pt-3 text-[11px] font-medium text-slate-500 hover:text-red-600">
                <LogOut className="size-4" /> Log out
              </button>
            </nav>

            <main className="min-w-0 flex-1">
              <Suspense fallback={<div className="flex min-h-80 items-center justify-center"><Loader2 className="size-8 animate-spin text-slate-400" /></div>}>
                {fullWidth ? children : <div className="flex min-h-80 w-full flex-col gap-5 rounded-2xl border bg-white p-5 md:p-6">{children}</div>}
              </Suspense>
            </main>
          </div>
        </div>
      </div>
    </BaseLayout>
  );
}
