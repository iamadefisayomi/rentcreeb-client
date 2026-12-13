"use client";

import Link from "next/link";
import { BellRing, CalendarCheck, PiggyBank, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreUrls } from "@/contexts/SiteConfig";

// Brand marks (Simple Icons, CC0).
const APPLE = "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";
const PLAY = "M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z";

type Store = { name: string; kicker: string; url: string; path: string };

/** "Download on the App Store" / "Get it on Google Play" buttons. Without a store link a button says "Coming soon" and opens the waitlist. */
export function StoreButtons({ className, size = "md" }: { className?: string; size?: "sm" | "md" }) {
  // Links set in the admin Control centre (App updates → Store links), else the build-time env values.
  const urls = useStoreUrls();
  const STORES: Store[] = [
    { name: "App Store", kicker: "Download on the", url: urls.ios, path: APPLE },
    { name: "Google Play", kicker: "Get it on", url: urls.android, path: PLAY },
  ];
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {STORES.map((s) => {
        const live = !!s.url;
        const inner = (
          <>
            <svg viewBox="0 0 24 24" aria-hidden className={cn("shrink-0 fill-current", size === "sm" ? "size-5" : "size-6")}><path d={s.path} /></svg>
            <span className="flex flex-col items-start leading-none">
              <span className="text-[9px] uppercase tracking-wide text-slate-300">{live ? s.kicker : "Coming soon to"}</span>{" "}
              <span className={cn("font-semibold", size === "sm" ? "text-xs" : "text-sm")}>{s.name}</span>
              {!live && <span className="sr-only">. Join the waitlist</span>}
            </span>
          </>
        );
        const cls = cn(
          "inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-black text-white transition-colors hover:bg-slate-800",
          size === "sm" ? "h-11 px-3.5" : "h-12 px-4",
        );
        return live ? (
          <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className={cls}>{inner}<span className="sr-only"> (opens in a new tab)</span></a>
        ) : (
          <Link key={s.name} href="/waitlist" className={cls}>{inner}</Link>
        );
      })}
    </div>
  );
}

const PERKS = [
  { icon: CalendarCheck, text: "Book and pay for inspections" },
  { icon: PiggyBank, text: "Save towards rent with RentKeepa" },
  { icon: Wrench, text: "Request repairs from vetted artisans" },
  { icon: BellRing, text: "Instant alerts for new homes and messages" },
];

/** Full-width "Get the RentCreeb app" call to action. */
export default function AppDownload({ id = "download" }: { id?: string }) {
  return (
    <section id={id} className="w-full scroll-mt-20 bg-slate-950 px-4 py-14 md:py-20">
      <div className="mx-auto grid w-full max-w-8xl items-center gap-10 md:grid-cols-2">
        <div className="flex flex-col items-start gap-4">
          <p className="text-xs font-medium uppercase text-blue-400">Get the app</p>
          <h2 className="text-2xl font-semibold text-white md:text-3xl">RentCreeb in your pocket, on iPhone and Android.</h2>
          <p className="max-w-md text-xs leading-relaxed text-slate-400">
            Everything on RentCreeb works best in the app: search, inspections, payments, savings, repairs and chat, with your account and history in sync everywhere.
          </p>
          <StoreButtons className="pt-2" />
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PERKS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><Icon className="size-5" /></span>
              <span className="text-xs font-medium text-slate-200">{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
