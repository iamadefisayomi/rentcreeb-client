"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase } from "lucide-react";
import { authClient } from "@/auth-client";
import { getMyApplications, type MyApplication } from "@/actions/careers";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  hired: "bg-emerald-50 text-emerald-700", offer: "bg-emerald-50 text-emerald-700", rejected: "bg-slate-100 text-slate-500", withdrawn: "bg-slate-100 text-slate-500",
};

/** "Your applications" for a signed-in visitor (the page itself stays cached; this loads in the browser). Nothing when signed out or none. */
export default function MyApplications({ className }: { className?: string }) {
  const { data: session } = authClient.useSession();
  const [apps, setApps] = useState<MyApplication[] | null>(null);
  const signedIn = !!session?.user;
  useEffect(() => { if (signedIn) void getMyApplications().then(setApps); }, [signedIn]);
  if (!signedIn || !apps?.length) return null;
  return (
    <section id="my-applications" className={cn("flex flex-col gap-3 rounded-2xl border bg-white p-5", className)}>
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Briefcase className="size-4 text-primary" /> Your applications</h3>
      <ul className="flex flex-col divide-y">
        {apps.map((a) => (
          <li key={a.id}>
            <Link href={a.statusUrl} className="group flex items-center justify-between gap-3 py-3">
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-medium text-slate-800 group-hover:text-primary">{a.roleTitle}</span>
                <span className="text-[11px] text-muted-foreground">Applied {new Date(a.appliedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-medium", TONE[a.stage] ?? "bg-blue-50 text-primary")}>{a.stageLabel}</span>
                <ArrowRight className="size-3.5 text-slate-400 group-hover:text-primary" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
