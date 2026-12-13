"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Eye, EyeOff, Hourglass, Lock } from "lucide-react";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { authClient } from "@/auth-client";
import { cn } from "@/lib/utils";
import Routes from "@/Routes";

type View = "loading" | "form" | "done" | "expired";
const RULES: [string, (p: string, c: string) => boolean][] = [
  ["8+ characters", (p) => p.length >= 8],
  ["An uppercase letter", (p) => /[A-Z]/.test(p)],
  ["A number", (p) => /\d/.test(p)],
  ["Passwords match", (p, c) => p.length > 0 && p === c],
];

/**
 * Where password-reset emails land (app, website and admin resets): www.rentcreeb.com/reset/password/new?token=…
 * Sends the new password with the token to the backend; the link works once and for one hour.
 */
export default function NewPasswordPage() {
  const [view, setView] = useState<View>("loading");
  const [token, setToken] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("token") ?? "";
    setToken(t);
    setView(t ? "form" : "expired");
  }, []);

  const ok = RULES.every(([, test]) => test(pw, pw2));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true); setError("");
    const r = await authClient.resetPassword({ token, newPassword: pw });
    setBusy(false);
    if (!r.error) return setView("done");
    if (r.error.code === "BAD_LINK" || /invalid|expired|already been used/i.test(r.error.message)) return setView("expired");
    setError(r.error.message || "Something went wrong. Please try again.");
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center bg-slate-50 px-3">
      <header className="flex w-full max-w-7xl justify-center py-6"><Logo /></header>
      <main className="flex w-full max-w-md flex-grow items-start justify-center pb-16 pt-4 md:items-center md:pt-0">
        <div className="w-full rounded-2xl border bg-white p-6 shadow-[0_10px_40px_rgba(17,26,51,0.06)] md:p-8">
          {view === "loading" && <div className="h-64 animate-pulse rounded-xl bg-slate-50" aria-busy="true" />}

          {view === "form" && (
            <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
              <div className="flex flex-col items-center gap-2 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"><Lock className="size-6" /></span>
                <h1 className="text-2xl font-semibold text-slate-800">Choose a new password</h1>
                <p className="text-xs text-muted-foreground">Pick a strong password you don&apos;t use anywhere else.</p>
              </div>

              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

              <PasswordField id="pw" label="New password" value={pw} onChange={setPw} show={show} onToggle={() => setShow((v) => !v)} autoFocus />
              <ul className="-mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5" aria-label="Password requirements">
                {RULES.map(([label, test]) => {
                  const met = test(pw, pw2);
                  return (
                    <li key={label} className={cn("flex items-center gap-1.5 text-[11px]", met ? "text-emerald-600" : "text-muted-foreground")}>
                      <span className={cn("flex size-3.5 items-center justify-center rounded-full border", met ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300")}>{met && <Check className="size-2.5" />}</span>
                      {label}
                    </li>
                  );
                })}
              </ul>
              <PasswordField id="pw2" label="Confirm new password" value={pw2} onChange={setPw2} show={show} onToggle={() => setShow((v) => !v)} />

              <Button type="submit" className="h-11 text-xs" disabled={!ok} loading={busy}>Update password</Button>
              <p className="text-center text-[11px] text-muted-foreground">This link works once and expires 1 hour after it was sent.</p>
            </form>
          )}

          {view === "done" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="size-7" /></span>
              <h1 className="text-2xl font-semibold text-slate-800">Password updated</h1>
              <p className="text-xs text-muted-foreground">You can now sign in with your new password on the website or in the RentCreeb app.</p>
              <Button asChild className="mt-2 h-11 w-full text-xs"><Link href={Routes.login}>Sign in</Link></Button>
              <Button asChild variant="outline" className="h-11 w-full text-xs"><a href="rentcreeb://">Open the RentCreeb app</a></Button>
            </div>
          )}

          {view === "expired" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-amber-50 text-amber-600"><Hourglass className="size-6" /></span>
              <h1 className="text-2xl font-semibold text-slate-800">This link has expired</h1>
              <p className="text-xs text-muted-foreground">Reset links work once and only for 1 hour. Request a new one and we&apos;ll email it to you straight away.</p>
              <Button asChild className="mt-2 h-11 w-full text-xs"><Link href="/reset/password">Request a new link</Link></Button>
              <Button asChild variant="outline" className="h-11 w-full text-xs"><Link href={Routes.login}>Back to sign in</Link></Button>
            </div>
          )}
        </div>
      </main>
      <p className="pb-6 text-[11px] text-muted-foreground">Need help? <Link href="/contact" className="font-medium text-primary underline">Contact RentCreeb Support</Link></p>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, show, onToggle, autoFocus }: {
  id: string; label: string; value: string; onChange: (v: string) => void; show: boolean; onToggle: () => void; autoFocus?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[11px] font-medium text-slate-700">{label}</label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="new-password" autoFocus={autoFocus}
          className="h-11 w-full rounded-xl border-2 border-slate-100 bg-slate-50 pl-3 pr-11 text-sm outline-none transition-colors focus:border-primary focus:bg-white" />
        <button type="button" onClick={onToggle} aria-label={show ? "Hide passwords" : "Show passwords"} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary">
          {show ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
        </button>
      </div>
    </div>
  );
}
