"use client";

import { useEffect } from "react";
import { hasConsent } from "@/lib/consent";

declare global { interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } }

/**
 * Google Analytics 4, only when a measurement ID is set in Admin → SEO and only after the visitor said yes to analytics
 * (lib/consent). IP anonymisation is on and ad features are off. RentCreeb's own analytics keep working without it.
 */
export default function GoogleAnalytics({ id }: { id: string | null }) {
  useEffect(() => {
    if (!id || !/^G-[A-Z0-9]{4,15}$/.test(id)) return;
    const start = () => {
      if (!hasConsent("analytics") || window.gtag) return;
      window.dataLayer = window.dataLayer ?? [];
      window.gtag = function gtag() { window.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
      window.gtag("js", new Date());
      window.gtag("config", id, { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
      const s = document.createElement("script");
      s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      document.head.appendChild(s);
    };
    start();
    window.addEventListener("rc:consent", start);
    return () => window.removeEventListener("rc:consent", start);
  }, [id]);
  return null;
}
