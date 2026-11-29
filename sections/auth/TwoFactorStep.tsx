"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/auth-client";
import useAlert from "@/hooks/useAlert";

/** Two-factor sign-in, step 2: the 6-digit code sent by SMS or email. */
export default function TwoFactorStep({ method, destination, onCancel }: { method: "sms" | "email"; destination: string; onCancel?: () => void }) {
  const { setAlert } = useAlert();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [to, setTo] = useState(destination);
  const [wait, setWait] = useState(45);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);

  const verify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (code.length !== 6) return;
    setBusy(true);
    const r = await authClient.twoFactor.verify(code);
    setBusy(false);
    if (r.error) { setAlert(r.error.code === "OTP_INVALID" ? "That code isn't right. Check it and try again." : r.error.message, "error"); if (r.error.code === "CHALLENGE_EXPIRED") onCancel?.(); }
  };
  const resend = async () => {
    const r = await authClient.twoFactor.resend();
    if (r.error) return setAlert(r.error.message, "error");
    if (r.data?.destination) setTo(r.data.destination);
    setWait(45); setCode(""); setAlert("A new code is on its way", "success");
  };

  return (
    <form onSubmit={verify} className="flex flex-col items-center gap-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"><ShieldCheck className="size-7" /></span>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-800">Two-factor sign-in</h2>
        <p className="text-xs text-muted-foreground">Enter the 6-digit code we sent by {method === "sms" ? "SMS" : "email"} to <b className="text-slate-700">{to}</b>.</p>
      </div>
      <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus
        aria-label="6-digit code" placeholder="••••••" className="h-12 w-48 rounded-xl border-2 border-slate-200 text-center text-xl tracking-[0.5em] outline-none focus:border-primary" />
      <Button type="submit" className="h-11 w-full text-xs" disabled={code.length !== 6} loading={busy}>Verify &amp; sign in</Button>
      <p className="text-[11px] text-muted-foreground">
        {wait > 0 ? <>Send a new code in {wait}s</> : <button type="button" onClick={resend} className="font-medium text-primary underline">Send a new code</button>}
        {onCancel && <> · <button type="button" onClick={onCancel} className="font-medium text-primary underline">Use a different account</button></>}
      </p>
    </form>
  );
}
