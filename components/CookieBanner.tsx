"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { ALL, NONE, readConsent, saveConsent, type ConsentChoice } from "@/lib/consent";
import { COOKIE_CATEGORIES } from "@/lib/legal";

/**
 * The cookie banner: asks before any optional tracking, with "Only essential" as easy as "Accept all", and lets the
 * visitor choose per purpose. Also renders Vercel's page analytics, only once analytics is allowed. Reopened by the
 * footer's "Cookie settings" link (rc:cookie-settings).
 */
export default function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [choice, setChoice] = useState<ConsentChoice>(NONE);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const c = readConsent();
    if (c) { setChoice(c); setAnalytics(c.analytics); } else setOpen(true);
    const reopen = () => { const cur = readConsent(); if (cur) setChoice(cur); setCustom(true); setOpen(true); };
    const changed = (e: Event) => setAnalytics(!!(e as CustomEvent).detail?.analytics);
    window.addEventListener("rc:cookie-settings", reopen);
    window.addEventListener("rc:consent", changed);
    return () => { window.removeEventListener("rc:cookie-settings", reopen); window.removeEventListener("rc:consent", changed); };
  }, []);

  const decide = (c: ConsentChoice) => { saveConsent(c); setChoice(c); setOpen(false); setCustom(false); };

  return (
    <>
      {analytics ? <Analytics /> : null}
      {open ? (
        <div role="dialog" aria-modal="false" aria-labelledby="cookie-title"
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl rounded-2xl border bg-white p-4 shadow-2xl sm:bottom-5 sm:p-5">
          <p id="cookie-title" className="text-sm font-semibold text-slate-900">Your privacy, your choice</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            We use essential storage to keep you signed in and keep the site secure. With your permission we would also like to
            measure how the site is used and personalise what you see. Nothing optional runs unless you say yes.{" "}
            <Link href="/privacy#cookies-and-similar-technologies" className="font-medium text-primary underline-offset-2 hover:underline">Privacy Policy</Link>
          </p>
          {custom ? (
            <ul className="mt-3 grid gap-2">
              {COOKIE_CATEGORIES.map((c) => (
                <li key={c.key} className="flex items-start justify-between gap-3 rounded-xl border bg-slate-50 p-3">
                  <span className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-slate-900">{c.title}</span>
                    <span className="text-[11px] leading-relaxed text-muted-foreground">{c.body}</span>
                  </span>
                  {c.locked ? (
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-muted-foreground">Always on</span>
                  ) : (
                    <input type="checkbox" aria-label={c.title} className="mt-0.5 size-4 shrink-0 accent-primary"
                      checked={choice[c.key as keyof ConsentChoice]}
                      onChange={(e) => setChoice((p) => ({ ...p, [c.key]: e.target.checked }))} />
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {custom ? (
              <button type="button" onClick={() => decide(choice)} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90">Save my choices</button>
            ) : (
              <button type="button" onClick={() => decide(ALL)} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90">Accept all</button>
            )}
            <button type="button" onClick={() => decide(NONE)} className="rounded-lg border px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">Only essential</button>
            {!custom ? (
              <button type="button" onClick={() => setCustom(true)} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900">Choose</button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
