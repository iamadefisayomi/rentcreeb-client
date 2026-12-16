"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { hasConsent } from "@/lib/consent";

/**
 * First-party website analytics. Sends page views, time on page and scroll depth, custom events (lib/track.ts),
 * outbound / call / WhatsApp / email clicks, Core Web Vitals and JavaScript errors to /api/a in small batches.
 *
 * Privacy: runs only after the visitor allows analytics in the cookie banner (lib/consent; NDPA 2023). A random
 * visitor id in localStorage (no cookie, no personal data), sessions end after 30 minutes idle,
 * query strings are not sent except search terms on listing pages (the backend keeps only a whitelist), and nothing
 * is sent when the browser asks not to be tracked (Do Not Track / Global Privacy Control).
 */
type Ev = { type: "pageview" | "event" | "leave" | "vital" | "error"; ts: number; path: string; title?: string; name?: string; value?: number; props?: Record<string, unknown>; query?: Record<string, string>; duration?: number; scroll?: number; entry?: boolean };
type Session = { id: string; last: number; landing: Record<string, string | null> };

const SESSION_IDLE = 30 * 60_000;
const uuid = () => (crypto?.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16)));
const optedOut = () => {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  return !hasConsent("analytics") || n.globalPrivacyControl === true || n.doNotTrack === "1" || (window as unknown as { doNotTrack?: string }).doNotTrack === "1" || n.msDoNotTrack === "1";
};
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const queue: Ev[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let ids: { vid: string; newVisitor: boolean } | null = null;
let errorsThisPage = 0;

function visitor() {
  if (ids) return ids;
  let vid = store.get("rc_vid"); let newVisitor = false;
  if (!vid || !/^[0-9a-f-]{36}$/i.test(vid)) { vid = uuid(); newVisitor = true; store.set("rc_vid", vid); }
  ids = { vid, newVisitor };
  return ids;
}
/** The current session; a new one after 30 minutes idle or when arriving from a campaign link. */
function session(touch = true): { s: Session; isNew: boolean } {
  const now = Date.now();
  let s: Session | null = null;
  try { s = JSON.parse(store.get("rc_sess") ?? "null"); } catch { s = null; }
  const p = new URLSearchParams(location.search);
  const utm = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].reduce((o, k) => ({ ...o, [k]: p.get(k)?.slice(0, 150) ?? null }), {} as Record<string, string | null>);
  const freshCampaign = !!utm.utm_source && s?.landing?.utm_source !== utm.utm_source;
  const isNew = !s || now - s.last > SESSION_IDLE || freshCampaign;
  if (isNew) {
    const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer.slice(0, 1000) : null;
    s = { id: uuid(), last: now, landing: { referrer: ref, ...utm } };
  }
  if (touch) { s!.last = now; store.set("rc_sess", JSON.stringify(s)); }
  return { s: s!, isNew };
}

function send(useBeacon = false) {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!queue.length) return;
  const batch = queue.splice(0, 50);
  const v = visitor(); const { s } = session(false);
  const body = JSON.stringify({
    vid: v.vid, sid: s.id, newVisitor: v.newVisitor, landing: s.landing,
    screen: Math.round(window.screen?.width ?? window.innerWidth), lang: navigator.language?.slice(0, 20), tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    events: batch,
  });
  if (useBeacon && navigator.sendBeacon) navigator.sendBeacon("/api/a", new Blob([body], { type: "application/json" }));
  else fetch("/api/a", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => null);
  if (queue.length) send(useBeacon);
}
function push(e: Omit<Ev, "ts" | "path"> & { path?: string }) {
  if (typeof window === "undefined" || optedOut()) return;
  queue.push({ ts: Date.now(), path: location.pathname, ...e });
  session(true);
  if (queue.length >= 20) send(); else if (!timer) timer = setTimeout(() => send(), 4000);
}

const SEARCH_KEYS = ["q", "search", "location", "area", "city", "state", "type", "category", "beds", "minPrice", "maxPrice", "purpose"];

export default function SiteAnalytics() {
  const pathname = usePathname();
  const search = useSearchParams();
  // Re-run the page-view effect when the visitor answers the cookie banner (no reload needed).
  const [consentTick, setConsentTick] = useState(0);
  useEffect(() => { const on = () => setConsentTick((t) => t + 1); window.addEventListener("rc:consent", on); return () => window.removeEventListener("rc:consent", on); }, []);
  const page = useRef<{ path: string; start: number; visible: number; since: number | null; scroll: number; reported?: boolean } | null>(null);

  useReportWebVitals((m) => {
    if (!["LCP", "INP", "CLS", "FCP", "TTFB"].includes(m.name)) return;
    push({ type: "vital", name: m.name, value: Math.round(m.value * (m.name === "CLS" ? 1000 : 1)) / (m.name === "CLS" ? 1000 : 1) });
  });

  // Page views (client-side navigations included) and the time spent on the previous page.
  useEffect(() => {
    if (optedOut() || pathname.startsWith("/api")) return;
    const leave = () => {
      const p = page.current; if (!p) return;
      if (p.reported) { page.current = null; return; } // already recorded when the tab was hidden
      const visible = p.visible + (p.since ? Date.now() - p.since : 0);
      push({ type: "leave", path: p.path, duration: Math.min(visible, 86_400_000), scroll: Math.min(100, Math.round(p.scroll)) });
      page.current = null;
    };
    leave();
    const { isNew } = session(false);
    const query: Record<string, string> = {};
    for (const k of SEARCH_KEYS) { const v = search.get(k); if (v) query[k] = v.slice(0, 80); }
    errorsThisPage = 0;
    push({ type: "pageview", path: pathname, title: document.title?.slice(0, 200), query: Object.keys(query).length ? query : undefined, entry: isNew });
    page.current = { path: pathname, start: Date.now(), visible: 0, since: document.visibilityState === "visible" ? Date.now() : null, scroll: 0 };
    return undefined;
  }, [pathname, search, consentTick]);

  // Visible time, scroll depth, flush on hide, custom events, clicks and errors: attached once.
  useEffect(() => {
    if (optedOut()) return;
    const onScroll = () => {
      const p = page.current; if (!p) return;
      const h = document.documentElement; const max = h.scrollHeight - window.innerHeight;
      p.scroll = Math.max(p.scroll, max > 0 ? (window.scrollY / max) * 100 : 100);
    };
    const onVisibility = () => {
      const p = page.current;
      if (document.visibilityState === "hidden") {
        if (p && p.since) { p.visible += Date.now() - p.since; p.since = null; }
        // One time-on-page record per view: the first time the page is hidden (tab switch, app switch or close).
        if (p && !p.reported) { push({ type: "leave", path: p.path, duration: Math.min(p.visible, 86_400_000), scroll: Math.min(100, Math.round(p.scroll)) }); p.reported = true; }
        send(true);
      } else if (p) p.since = Date.now();
    };
    const onTrack = (e: Event) => {
      const d = (e as CustomEvent<{ name: string; props?: Record<string, unknown> }>).detail;
      if (d?.name) push({ type: "event", name: String(d.name).slice(0, 60), props: d.props });
    };
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("a, button, [data-track]") as HTMLElement | null;
      if (!el) return;
      const tagged = el.closest("[data-track]") as HTMLElement | null;
      if (tagged) { push({ type: "event", name: tagged.dataset.track!.slice(0, 60), props: tagged.dataset.trackLabel ? { label: tagged.dataset.trackLabel.slice(0, 120) } : undefined }); return; }
      const href = (el as HTMLAnchorElement).href; if (!href) return;
      if (href.startsWith("tel:")) push({ type: "event", name: "call_click" });
      else if (href.startsWith("mailto:")) push({ type: "event", name: "email_click" });
      else if (/wa\.me|whatsapp\.com/i.test(href)) push({ type: "event", name: "whatsapp_click" });
      else { try { const u = new URL(href); if (u.origin !== location.origin && /^https?:$/.test(u.protocol)) push({ type: "event", name: "outbound_click", props: { label: u.hostname.replace(/^www\./, "") } }); } catch { /* ignore */ } }
    };
    const onError = (e: ErrorEvent) => {
      if (errorsThisPage++ >= 5) return;
      const src = e.filename ? e.filename.split("?")[0].split("/").slice(-1)[0] : null;
      push({ type: "error", name: String(e.message || "Error").slice(0, 120), props: { src, line: e.lineno ?? null } });
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      if (errorsThisPage++ >= 5) return;
      const r = e.reason as { message?: string } | string | undefined;
      push({ type: "error", name: `Unhandled: ${String(typeof r === "string" ? r : r?.message ?? "promise rejection")}`.slice(0, 120) });
    };
    const onHide = () => send(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("rc:track", onTrack);
    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("rc:track", onTrack);
      document.removeEventListener("click", onClick, { capture: true }); window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  return null;
}
