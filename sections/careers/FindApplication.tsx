"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { sendStatusLink } from "@/actions/careers";

/** "Already applied?": emails the private link(s) to the applicant's own inbox. */
export default function FindApplication({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await sendStatusLink(email); setMsg({ ok: r.success, text: r.message }); }); }}
      className={`flex flex-col gap-2 ${compact ? "" : "rounded-2xl border bg-white p-5"}`}>
      <h3 className="text-sm font-semibold text-slate-800">Already applied?</h3>
      <p className="text-[11px] leading-relaxed text-muted-foreground">Enter the email you applied with and we will send you the link to follow your application.</p>
      <div className="flex gap-2">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
          className="h-10 min-w-0 flex-1 rounded-lg border-2 border-slate-100 bg-slate-50 px-3 text-xs outline-none focus:border-primary" />
        <Button type="submit" variant="outline" className="h-10 text-xs" loading={pending}>Send link</Button>
      </div>
      {msg && <p className={`text-[11px] ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
