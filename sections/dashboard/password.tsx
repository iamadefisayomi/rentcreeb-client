"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Eye, EyeOff, KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/auth-client";
import { useAuth } from "@/hooks/useAuth";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import Routes from "@/Routes";

/** Same rules as the backend (lib/common passwordSchema): 8+ characters, an uppercase letter and a number. */
const RULES: [string, (p: string) => boolean][] = [
  ["At least 8 characters", (p) => p.length >= 8],
  ["An uppercase letter", (p) => /[A-Z]/.test(p)],
  ["A number", (p) => /\d/.test(p)],
];
const strong = (p: string) => RULES.every(([, ok]) => ok(p));

type Account = { id: string; providerId: string };

/** Account → Password & security: sign-in methods, change or set a password. */
export default function PasswordSecurity() {
  const { user } = useAuth();
  const { setAlert } = useAlert();
  const [accounts, setAccounts] = useState<Account[] | null>(null);

  const load = async () => {
    const { data, error } = await authClient.listAccounts();
    if (error) setAlert(error.message, "error");
    setAccounts(data ?? []);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const hasPassword = !!accounts?.some((a) => a.providerId === "credential");
  const google = !!accounts?.some((a) => a.providerId === "google");
  const methods = accounts?.length ?? 0;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">Password &amp; security</h1>
        <p className="text-xs text-muted-foreground">Manage how you sign in to RentCreeb on the website and in the app.</p>
      </div>

      <Card title="Sign-in methods" icon={ShieldCheck}>
        {accounts === null ? (
          <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> Loading…</p>
        ) : (
          <ul className="divide-y">
            <Method icon={<Mail className="size-4 text-slate-600" />} name="Email & password" detail={user?.email ?? ""} on={hasPassword} />
            <GoogleMethod connected={google} canDisconnect={methods > 1} onChanged={load} />
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground">Keep at least one way to sign in. Signing in with Google uses the same account when the email matches.</p>
      </Card>

      {accounts !== null && (hasPassword ? <ChangePassword /> : <SetPassword onDone={load} />)}
    </div>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon: typeof KeyRound; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
      <h2 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Icon className="size-4 text-primary" /> {title}</h2>
      {children}
    </section>
  );
}

function Method({ icon, name, detail, on, action }: { icon: React.ReactNode; name: string; detail?: string; on: boolean; action?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className="flex size-9 items-center justify-center rounded-lg bg-slate-50">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-slate-800">{name}</span>
        <span className="block truncate text-[11px] text-muted-foreground">{detail}</span>
      </span>
      {action ?? <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", on ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{on ? "On" : "Not set"}</span>}
    </li>
  );
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2a7.2 7.2 0 0 1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1a7.2 7.2 0 0 1 6.7-4.9z" />
  </svg>
);

function GoogleMethod({ connected, canDisconnect, onChanged }: { connected: boolean; canDisconnect: boolean; onChanged: () => void }) {
  const { loginWithSocial } = useAuth();
  const { setAlert } = useAlert();
  const [busy, setBusy] = useState(false);
  const disconnect = async () => {
    setBusy(true);
    const { error } = await authClient.unlinkAccount({ providerId: "google" });
    setBusy(false);
    if (error) return setAlert(error.message, "error");
    setAlert("Google disconnected", "success");
    onChanged();
  };
  return (
    <Method icon={<GoogleIcon />} name="Google" detail={connected ? "Connected" : "Sign in with your Google account"} on={connected}
      action={connected ? (
        <Button variant="outline" className="h-8 text-[11px]" loading={busy} disabled={!canDisconnect} title={canDisconnect ? undefined : "Add a password first"} onClick={disconnect}>Disconnect</Button>
      ) : (
        <Button variant="outline" className="h-8 text-[11px]" onClick={() => loginWithSocial("google")}>Connect</Button>
      )} />
  );
}

function PasswordField({ label, value, onChange, autoComplete, error }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string; error?: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <span className={cn("flex h-11 items-center rounded-xl border-2 bg-slate-50 pr-1 focus-within:border-primary", error ? "border-red-300" : "border-slate-100")}>
        <input type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} className="h-full min-w-0 flex-1 bg-transparent px-3 text-xs text-slate-800 outline-none" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="rounded-lg p-2 text-slate-400 hover:text-slate-700">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </span>
      {error && <span className="text-[11px] text-red-600">{error}</span>}
    </label>
  );
}

function Rules({ password }: { password: string }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {RULES.map(([l, ok]) => (
        <li key={l} className={cn("flex items-center gap-1 text-[11px]", ok(password) ? "text-emerald-600" : "text-slate-400")}><Check className="size-3" />{l}</li>
      ))}
    </ul>
  );
}

function ChangePassword() {
  const { setAlert } = useAlert();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const mismatch = !!confirm && confirm !== next;
  const same = !!next && next === current;
  const ok = !!current && strong(next) && next === confirm && !same;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    setBusy(true);
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next });
    setBusy(false);
    if (error) return setAlert(error.message || "Could not update your password", "error");
    setAlert("Password updated", "success");
    setCurrent(""); setNext(""); setConfirm("");
  };

  return (
    <Card title="Change password" icon={KeyRound}>
      <form onSubmit={submit} className="flex max-w-md flex-col gap-4">
        <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" error={same ? "Choose a password different from your current one" : undefined} />
        <Rules password={next} />
        <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" error={mismatch ? "Passwords do not match" : undefined} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" className="h-10 text-xs" loading={busy} disabled={!ok}>Update password</Button>
          <Link href={Routes.resetPassword} className="text-[11px] font-medium text-primary hover:underline">Forgot your current password?</Link>
        </div>
      </form>
    </Card>
  );
}

function SetPassword({ onDone }: { onDone: () => void }) {
  const { setAlert } = useAlert();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = strong(pw) && pw === confirm;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    setBusy(true);
    const { error } = await authClient.setPassword({ newPassword: pw });
    setBusy(false);
    if (error) return setAlert(error.message, "error");
    setAlert("Password added. You can now sign in with your email too.", "success");
    setPw(""); setConfirm("");
    onDone();
  };
  return (
    <Card title="Add a password" icon={KeyRound}>
      <p className="text-[11px] text-muted-foreground">You sign in with Google. Add a password to also sign in with your email address.</p>
      <form onSubmit={submit} className="flex max-w-md flex-col gap-4">
        <PasswordField label="New password" value={pw} onChange={setPw} autoComplete="new-password" />
        <Rules password={pw} />
        <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" error={confirm && confirm !== pw ? "Passwords do not match" : undefined} />
        <Button type="submit" className="h-10 self-start text-xs" loading={busy} disabled={!ok}>Add password</Button>
      </form>
    </Card>
  );
}
