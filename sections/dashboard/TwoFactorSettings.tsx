"use client";

import { useState } from "react";
import { Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { disableTwoFactor, enableTwoFactor, getTwoFactorStatus, requestTwoFactorDisable, startTwoFactorSetup, type TwoFactorMethod, type TwoFactorStatus } from "@/actions/twoFactor";

/**
 * Two-factor authentication card (Password page). On: signing in also needs a 6-digit code sent by SMS or email.
 * Turning it on or off is confirmed with a code.
 */
export default function TwoFactorSettings({ initial }: { initial: TwoFactorStatus | null }) {
  const { setAlert } = useAlert();
  const [st, setSt] = useState(initial);
  const [mode, setMode] = useState<null | "enable" | "disable">(null);
  const [method, setMethod] = useState<TwoFactorMethod>(initial?.methods.sms.available ? "sms" : "email");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  if (!st) return null;
  const reset = () => { setMode(null); setSentTo(null); setCode(""); };
  const send = async () => {
    setBusy(true);
    const r = mode === "enable" ? await startTwoFactorSetup(method) : await requestTwoFactorDisable();
    setBusy(false);
    if (!r.success) return setAlert(r.message, "error");
    setSentTo(r.data.destination);
  };
  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = mode === "enable" ? await enableTwoFactor(method, code) : await disableTwoFactor(code);
    if (!r.success) { setBusy(false); return setAlert(r.code === "OTP_INVALID" ? "That code isn't right. Check it and try again." : r.message, "error"); }
    const s = await getTwoFactorStatus();
    setBusy(false);
    if (s.success) setSt(s.data);
    setAlert(r.message, "success"); reset();
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-5" /></span>
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">Two-factor authentication
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", st.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600")}>{st.enabled ? "On" : "Off"}</span>
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {st.enabled ? `Signing in also needs a code sent by ${st.method === "sms" ? `SMS to ${st.methods.sms.destination}` : `email to ${st.methods.email.destination}`}.`
                : "Add an extra layer of security: after your password (or Google), signing in also needs a 6-digit code sent to your phone or email."}
            </p>
          </div>
        </div>
        {!mode && <Button variant={st.enabled ? "outline" : "default"} className="h-9 shrink-0 text-[11px]" onClick={() => setMode(st.enabled ? "disable" : "enable")}>{st.enabled ? "Turn off" : "Turn on"}</Button>}
      </div>

      {mode && !sentTo && (
        <div className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4">
          {mode === "enable" ? (
            <>
              <p className="text-[11px] font-medium text-slate-700">Where should we send your sign-in codes?</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(["sms", "email"] as TwoFactorMethod[]).map((m) => {
                  const a = st.methods[m]; const Icon = m === "sms" ? MessageSquare : Mail;
                  return (
                    <button key={m} type="button" disabled={!a.available} onClick={() => setMethod(m)} aria-pressed={method === m}
                      className={cn("flex items-center gap-3 rounded-xl border-2 bg-white p-3 text-left disabled:opacity-50", method === m ? "border-primary" : "border-slate-100")}>
                      <Icon className={cn("size-4", method === m ? "text-primary" : "text-slate-400")} />
                      <span><span className="block text-xs font-medium text-slate-800">{m === "sms" ? "Text message (SMS)" : "Email"}</span>
                        <span className="block text-[10px] text-muted-foreground">{a.available ? a.destination : m === "sms" ? "Verify your phone in the RentCreeb app first" : "Add an email address first"}</span></span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : <p className="text-[11px] text-slate-700">We&apos;ll send a code to confirm it&apos;s you. After this, signing in only needs your password.</p>}
          <div className="flex gap-2">
            <Button className="h-9 text-[11px]" loading={busy} disabled={mode === "enable" && !st.methods[method].available} onClick={send}>Send code</Button>
            <Button variant="ghost" className="h-9 text-[11px]" onClick={reset}>Cancel</Button>
          </div>
        </div>
      )}

      {mode && sentTo && (
        <form onSubmit={confirm} className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4">
          <p className="text-[11px] text-slate-700">Enter the 6-digit code we sent to <b>{sentTo}</b>.</p>
          <div className="flex flex-wrap gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus aria-label="6-digit code"
              className="h-10 w-40 rounded-xl border-2 border-slate-200 bg-white text-center text-base tracking-[0.4em] outline-none focus:border-primary" />
            <Button type="submit" variant={mode === "disable" ? "destructive" : "default"} className="h-10 text-[11px]" disabled={code.length !== 6} loading={busy}>{mode === "enable" ? "Turn on" : "Turn off"}</Button>
            <Button type="button" variant="ghost" className="h-10 text-[11px]" onClick={send} disabled={busy}>Send a new code</Button>
            <Button type="button" variant="ghost" className="h-10 text-[11px]" onClick={reset}>Cancel</Button>
          </div>
        </form>
      )}
    </section>
  );
}
