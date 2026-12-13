"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

/** Share the listing: the phone's share sheet where there is one, otherwise copy the link. */
export default function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href.split("#")[0];
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch { /* closed */ }
      return;
    }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* not allowed */ }
  };
  return (
    <button type="button" onClick={share}
      className="flex h-9 items-center gap-1.5 rounded-full border bg-white px-3.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50">
      {copied ? <Check aria-hidden className="size-3.5 text-emerald-600" /> : <Share2 aria-hidden className="size-3.5" />}
      <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}
