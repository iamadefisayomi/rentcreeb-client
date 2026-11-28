"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, CalendarClock, CheckCircle2, Info, Pause, PencilLine, Play, Plus, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import useAlert from "@/hooks/useAlert";
import {
  createRentKeepaGoal, depositToRentKeepa, previewRentKeepa, updateRentKeepaGoal, withdrawFromRentKeepa,
  type RentFrequency, type RentKeepaFrequency, type RentKeepaHistoryItem, type RentKeepaInsights, type RentKeepaPlan, type RentKeepaStatus,
} from "@/actions/rentkeepa";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
const num = (s: string) => Number(String(s).replace(/\D/g, "")) || 0;
const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const PER: Record<string, string> = { daily: "per day", weekly: "per week", monthly: "per month", custom: "each time", flexible: "per month (suggested)" };

const STATUS: Record<RentKeepaStatus, { label: string; cls: string }> = {
  completed: { label: "Target reached", cls: "bg-emerald-50 text-emerald-700" },
  ahead: { label: "Ahead of plan", cls: "bg-emerald-50 text-emerald-700" },
  on_track: { label: "On track", cls: "bg-blue-50 text-primary" },
  behind: { label: "Behind plan", cls: "bg-amber-50 text-amber-700" },
  overdue: { label: "Rent date reached", cls: "bg-red-50 text-red-700" },
  no_deadline: { label: "No rent date", cls: "bg-slate-100 text-slate-600" },
};

type Data = { plan: RentKeepaPlan | null; history: RentKeepaHistoryItem[] } | null;

export default function RentKeepaDashboard({ data, error, returnedFromDeposit }: { data: Data; error: string | null; returnedFromDeposit: boolean }) {
  const router = useRouter();
  // After Paystack, the backend credits the deposit from the webhook; refresh once it has had a moment.
  useEffect(() => {
    if (!returnedFromDeposit) return;
    const t = setTimeout(() => router.replace("/dashboard/engagement/rentkeepa"), 4000);
    return () => clearTimeout(t);
  }, [returnedFromDeposit, router]);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">RentKeepa</h1>
        <p className="text-xs text-muted-foreground">Rent smarter. Save consistently. Stay housed. <Link href="/rentkeepa" className="text-primary hover:underline">How it works</Link></p>
      </div>
      {returnedFromDeposit && <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Thanks! Your deposit is being confirmed; your balance updates in a few seconds.</p>}
      {error ? <p className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>
        : data?.plan ? <Overview plan={data.plan} history={data.history} /> : <GoalForm />}
    </div>
  );
}

// ───────────────────────── Overview ─────────────────────────
function Overview({ plan, history }: { plan: RentKeepaPlan; history: RentKeepaHistoryItem[] }) {
  const router = useRouter();
  const { setAlert } = useAlert();
  const [dialog, setDialog] = useState<null | "deposit" | "withdraw" | "edit">(null);
  const [pending, start] = useTransition();
  const i = plan.insights;
  const st = STATUS[i.status];
  const per = plan.frequency === "custom" ? `every ${plan.interval_days} days` : PER[plan.frequency];

  const togglePause = () => start(async () => {
    const res = await updateRentKeepaGoal(plan.id, { status: plan.status === "paused" ? "active" : "paused" });
    setAlert(res.message ?? "", res.success ? "success" : "error");
    router.refresh();
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Readiness */}
      <section className="rounded-2xl border bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="truncate text-sm font-semibold text-slate-800">{plan.name}</h2>
          <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-medium", plan.status === "paused" ? "bg-slate-100 text-slate-600" : st.cls)}>{plan.status === "paused" ? "Paused" : st.label}</span>
        </div>
        <p className="mt-3 text-2xl font-semibold text-slate-900">{naira(i.savedKobo)}</p>
        <p className="text-[11px] text-muted-foreground">saved of {naira(i.targetKobo)} target</p>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={i.progressPercent} aria-valuemin={0} aria-valuemax={100}>
          <div className={cn("h-full rounded-full", i.status === "behind" || i.status === "overdue" ? "bg-amber-500" : "bg-primary")} style={{ width: `${i.progressPercent}%` }} />
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">{i.progressPercent}% of your rent target</p>
        {i.message && <p className="mt-3 text-xs font-medium text-slate-700">{i.message}</p>}
        {i.status === "behind" && i.catchUpExtraKobo > 0 && (
          <p className="mt-1 text-xs text-amber-700">That is about {naira(i.catchUpExtraKobo)} more {per} than your current plan. You can raise your contribution, add a one-off deposit or adjust your goal.</p>
        )}
      </section>

      {/* Dashboard (§5.3) */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile k="Rent target" v={naira(i.targetKobo)} />
        <Tile k="Total saved" v={naira(i.savedKobo)} tone="text-emerald-600" />
        <Tile k="Remaining" v={naira(i.remainingKobo)} />
        <Tile k="Progress" v={`${i.progressPercent}%`} />
        <Tile k="Rent due" v={i.dueDate ? fmtDate(i.dueDate) : "Not set"} />
        <Tile k="Days remaining" v={i.daysRemaining != null ? String(i.daysRemaining) : "—"} tone="text-amber-700" />
        <Tile k="Recommended" v={naira(i.recommendedKobo)} sub={plan.frequency === "flexible" ? PER.flexible : per} tone="text-primary" />
        <Tile k="Your plan" v={plan.frequency === "flexible" ? "Flexible" : naira(plan.contribution_kobo)} sub={plan.frequency === "flexible" ? "any amount" : per} />
      </section>
      {(i.externalSavedKobo > 0 || i.consistencyPercent != null) && (
        <p className="text-[11px] text-muted-foreground">
          {i.externalSavedKobo > 0 && <>Includes {naira(i.externalSavedKobo)} saved elsewhere; your RentKeepa balance is {naira(i.heldKobo)}. </>}
          {i.consistencyPercent != null && <>You saved in {i.consistencyPercent}% of your planned periods so far.</>}
        </p>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <Button className="h-10 text-xs" disabled={plan.status === "paused"} onClick={() => setDialog("deposit")}><Plus className="mr-1 size-3.5" /> Add money</Button>
        <Button variant="outline" className="h-10 text-xs" disabled={plan.saved_kobo <= 0} onClick={() => setDialog("withdraw")}><ArrowDownToLine className="mr-1 size-3.5" /> Withdraw</Button>
        <Button variant="outline" className="h-10 text-xs" onClick={() => setDialog("edit")}><PencilLine className="mr-1 size-3.5" /> Edit goal</Button>
        <Button variant="ghost" className="h-10 text-xs" loading={pending} disabled={plan.status === "completed"} onClick={togglePause}>
          {plan.status === "paused" ? <><Play className="mr-1 size-3.5" /> Resume</> : <><Pause className="mr-1 size-3.5" /> Pause</>}
        </Button>
      </div>
      {plan.saved_kobo > 0 && <p className="text-[11px] text-muted-foreground">To pay rent from your savings, open RentKeepa in the RentCreeb app and tap “Pay Rent with RentKeepa”.</p>}

      {/* History (§5.4) */}
      <section className="rounded-2xl border bg-white p-5">
        <h3 className="mb-2 text-sm font-semibold text-slate-800">Savings history</h3>
        {history.length ? (
          <ul className="divide-y">
            {history.slice(0, 20).map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3">
                  <span className={cn("flex size-8 items-center justify-center rounded-lg", h.status === "successful" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500")}>
                    {h.kind === "deposit" ? <TrendingUp className="size-4" /> : h.kind === "withdrawal" ? <ArrowDownToLine className="size-4" /> : <CheckCircle2 className="size-4" />}
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-800">{h.kind === "deposit" ? "Deposit" : h.kind === "withdrawal" ? "Moved to wallet" : "Paid towards rent"}</p>
                    <p className="text-[11px] text-muted-foreground">{fmtDate(h.date)} · <span className={cn(h.status === "successful" && "text-emerald-600", h.status === "pending" && "text-amber-600", h.status === "failed" && "text-red-600")}>{h.status}</span></p>
                  </div>
                </div>
                <span className={cn("text-xs font-semibold", h.status !== "successful" && "text-muted-foreground line-through", h.status === "successful" && h.kind === "deposit" && "text-emerald-600")}>
                  {h.kind === "deposit" ? "+" : "−"}{naira(h.amountKobo)}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="py-3 text-xs text-muted-foreground">No activity yet. Add money to make your first deposit.</p>}
      </section>

      <FinancingNote />

      <DepositDialog open={dialog === "deposit"} onClose={() => setDialog(null)} plan={plan} />
      <WithdrawDialog open={dialog === "withdraw"} onClose={() => setDialog(null)} plan={plan} />
      <EditDialog open={dialog === "edit"} onClose={() => setDialog(null)} plan={plan} />
    </div>
  );
}

function Tile({ k, v, sub, tone }: { k: string; v: string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-xl border bg-white p-3">
      <p className="text-[11px] text-muted-foreground">{k}</p>
      <p className={cn("mt-1 truncate text-sm font-semibold text-slate-800", tone)}>{v}</p>
      {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function FinancingNote() {
  return (
    <section className="flex gap-3 rounded-2xl border bg-slate-50 p-4">
      <Info className="mt-0.5 size-4 shrink-0 text-primary" />
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        <span className="font-medium text-slate-700">Need extra support for rent?</span> We are working with licensed financial partners so eligible savers can explore rent financing. It is not available yet. When it is, the partner alone decides eligibility and terms. RentCreeb is not a lender, and saving with RentKeepa does not guarantee approval.
      </p>
    </section>
  );
}

// ───────────────────────── Dialogs ─────────────────────────
function MoneyField({ label, value, onChange, hint, error }: { label: string; value: string; onChange: (v: string) => void; hint?: string; error?: string }) {
  const n = num(value);
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <div className={cn("flex h-11 items-center gap-2 rounded-xl border-2 bg-slate-50 px-3 focus-within:border-primary", error && "border-red-300")}>
        <span className="text-sm font-semibold text-primary">₦</span>
        <input inputMode="numeric" className="w-full bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400" placeholder="0"
          value={n ? n.toLocaleString("en-NG") : ""} onChange={(e) => onChange(e.target.value)} />
      </div>
      {error ? <span className="text-[11px] text-red-600">{error}</span> : hint ? <span className="text-[11px] text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function DepositDialog({ open, onClose, plan }: { open: boolean; onClose: () => void; plan: RentKeepaPlan }) {
  const { setAlert } = useAlert();
  const [amount, setAmount] = useState("");
  const [pending, start] = useTransition();
  const presets = Array.from(new Set([plan.insights.recommendedKobo, Number(plan.contribution_kobo)].filter((k) => k >= 10000)));
  const pay = (kobo: number) => start(async () => {
    const res = await depositToRentKeepa(plan.id, kobo);
    if (!res.success) { setAlert(res.message, "error"); return; }
    window.location.href = res.data.url;
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader><DialogTitle className="text-sm">Add money</DialogTitle><DialogDescription className="text-xs">Paid securely with Paystack.</DialogDescription></DialogHeader>
        <div className="flex flex-col gap-2">
          {presets.map((k) => (
            <Button key={k} variant="outline" className="h-10 justify-between text-xs" loading={pending} onClick={() => pay(k)}>
              <span>{naira(k)}</span><span className="text-muted-foreground">{k === plan.insights.recommendedKobo ? "recommended" : "your plan"}</span>
            </Button>
          ))}
          <MoneyField label="Or enter an amount" value={amount} onChange={setAmount} hint="Any amount from ₦100" />
          <Button className="h-10 text-xs" disabled={num(amount) < 100} loading={pending} onClick={() => pay(num(amount) * 100)}>Continue to payment</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WithdrawDialog({ open, onClose, plan }: { open: boolean; onClose: () => void; plan: RentKeepaPlan }) {
  const router = useRouter();
  const { setAlert } = useAlert();
  const [amount, setAmount] = useState("");
  const [pending, start] = useTransition();
  const max = Math.floor(Number(plan.saved_kobo) / 100);
  const n = num(amount);
  const go = () => start(async () => {
    const res = await withdrawFromRentKeepa(plan.id, n * 100);
    setAlert(res.message ?? "", res.success ? "success" : "error");
    if (res.success) { onClose(); setAmount(""); router.refresh(); }
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader><DialogTitle className="text-sm">Withdraw savings</DialogTitle>
          <DialogDescription className="text-xs">Available {naira(plan.saved_kobo)}. The money moves to your RentCreeb wallet; send it to your bank from Wallet in the app.</DialogDescription></DialogHeader>
        <div className="flex flex-col gap-2">
          <MoneyField label="Amount" value={amount} onChange={setAmount} error={n > max ? "That is more than your balance" : undefined} />
          <button type="button" className="self-start text-[11px] font-medium text-primary hover:underline" onClick={() => setAmount(String(max))}>Use full balance</button>
          {n > 0 && n <= max && plan.insights.remainingKobo > 0 && <p className="text-[11px] text-amber-700">This leaves you {naira(plan.insights.remainingKobo + n * 100)} short of your rent target.</p>}
          <Button className="h-10 text-xs" disabled={n < 1 || n > max} loading={pending} onClick={go}>Move to wallet</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditDialog({ open, onClose, plan }: { open: boolean; onClose: () => void; plan: RentKeepaPlan }) {
  const router = useRouter();
  const { setAlert } = useAlert();
  const [rent, setRent] = useState(String(Math.round(Number(plan.rent_kobo ?? plan.target_kobo) / 100)));
  const [extras, setExtras] = useState(String(Math.round(Number(plan.extras_kobo ?? 0) / 100)));
  const [due, setDue] = useState(plan.target_date ?? "");
  const [contribution, setContribution] = useState(String(Math.round(Number(plan.contribution_kobo) / 100)));
  const [reminders, setReminders] = useState(plan.reminders_enabled !== false);
  const [pending, start] = useTransition();
  const save = () => start(async () => {
    const res = await updateRentKeepaGoal(plan.id, {
      rentKobo: num(rent) * 100, extrasKobo: num(extras) * 100, dueDate: due || null, remindersEnabled: reminders,
      contributionKobo: plan.frequency === "flexible" ? undefined : num(contribution) * 100,
    });
    setAlert(res.message ?? "", res.success ? "success" : "error");
    if (res.success) { onClose(); router.refresh(); }
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader><DialogTitle className="text-sm">Edit rent goal</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-3">
          <MoneyField label="Rent" value={rent} onChange={setRent} />
          <MoneyField label="Extras" value={extras} onChange={setExtras} hint="Moving costs, fees, deposit or an emergency buffer" />
          <label className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-700">Rent due date</span>
            <input type="date" min={inDays(1)} max={inDays(3 * 365)} value={due} onChange={(e) => setDue(e.target.value)} className="h-11 rounded-xl border-2 bg-slate-50 px-3 text-xs outline-none focus:border-primary" />
          </label>
          {plan.frequency !== "flexible" && <MoneyField label={`Contribution (${plan.frequency === "custom" ? `every ${plan.interval_days} days` : PER[plan.frequency]})`} value={contribution} onChange={setContribution} hint={`Recommended: ${naira(plan.insights.recommendedKobo)}`} />}
          <label className="flex items-center justify-between gap-3 text-xs text-slate-700">
            <span>Saving reminders</span>
            <input type="checkbox" checked={reminders} onChange={(e) => setReminders(e.target.checked)} className="size-4 accent-[hsl(var(--primary))]" />
          </label>
          <Button className="h-10 text-xs" disabled={num(rent) < 10000} loading={pending} onClick={save}>Save changes</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ───────────────────────── New goal (§5.1–5.2) ─────────────────────────
const RENT_FREQS: [RentFrequency, string][] = [["annual", "Yearly"], ["biannual", "Every 6 months"], ["quarterly", "Every 3 months"], ["monthly", "Monthly"], ["other", "Other"]];
const FREQS: [RentKeepaFrequency, string, string][] = [
  ["daily", "Daily", "Small amounts every day"], ["weekly", "Weekly", "Good for weekly earners"], ["monthly", "Monthly", "Good for salary earners"],
  ["custom", "Custom", "Every few days"], ["flexible", "Flexible", "Whenever you have money"],
];

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={cn("rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors", active ? "border-primary bg-primary text-white" : "bg-white text-slate-700 hover:border-primary")}>{children}</button>;
}

function GoalForm() {
  const router = useRouter();
  const { setAlert } = useAlert();
  const [rent, setRent] = useState("");
  const [rentFreq, setRentFreq] = useState<RentFrequency>("annual");
  const [due, setDue] = useState("");
  const [already, setAlready] = useState("");
  const [extras, setExtras] = useState("");
  const [freq, setFreq] = useState<RentKeepaFrequency>("monthly");
  const [interval, setInterval] = useState(14);
  const [contribution, setContribution] = useState("");
  const [name, setName] = useState(`Rent ${new Date().getFullYear() + 1}`);
  const [preview, setPreview] = useState<RentKeepaInsights | null>(null);
  const [pending, start] = useTransition();
  const r = num(rent), a = num(already), x = num(extras);
  const ready = r >= 10000 && !!due && a < r + x;

  useEffect(() => {
    if (!ready) { setPreview(null); return; }
    let live = true;
    const t = setTimeout(async () => {
      const res = await previewRentKeepa({ rentKobo: r * 100, extrasKobo: x * 100, alreadySavedKobo: a * 100, dueDate: due, frequency: freq, intervalDays: freq === "custom" ? interval : undefined });
      if (live && res.success) setPreview(res.data);
    }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [r, x, a, due, freq, interval, ready]);

  const recommended = preview ? Math.round(preview.recommendedKobo / 100) : 0;
  const chosen = num(contribution) || recommended;
  const submit = () => start(async () => {
    const res = await createRentKeepaGoal({
      name, rentKobo: r * 100, rentFrequency: rentFreq, dueDate: due, alreadySavedKobo: a * 100, extrasKobo: x * 100,
      frequency: freq, intervalDays: freq === "custom" ? interval : undefined, contributionKobo: freq === "flexible" || !chosen ? undefined : chosen * 100,
    });
    setAlert(res.message ?? "", res.success ? "success" : "error");
    if (res.success) router.refresh();
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Create your rent goal</h2>
          <p className="text-xs text-muted-foreground">Tell us about your rent and we will work out a savings plan.</p>
        </div>
        <MoneyField label="How much is your rent?" value={rent} onChange={setRent} hint="Your current or expected next rent" />
        <div className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-700">How often do you pay rent?</span>
          <div className="flex flex-wrap gap-2">{RENT_FREQS.map(([k, l]) => <Pill key={k} active={rentFreq === k} onClick={() => setRentFreq(k)}>{l}</Pill>)}</div>
        </div>
        <label className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-700">When is your next rent due?</span>
          <input type="date" min={inDays(7)} max={inDays(3 * 365)} value={due} onChange={(e) => setDue(e.target.value)} className="h-11 rounded-xl border-2 bg-slate-50 px-3 text-xs outline-none focus:border-primary" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Already saved (optional)" value={already} onChange={setAlready} hint="Saved elsewhere; counts towards progress" />
          <MoneyField label="Extras (optional)" value={extras} onChange={setExtras} hint="Moving, agency/legal fees, deposit, emergencies" />
        </div>
        <div className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-700">How would you like to save?</span>
          <div className="grid gap-2 sm:grid-cols-5">
            {FREQS.map(([k, l, d]) => (
              <button key={k} type="button" onClick={() => { setFreq(k); setContribution(""); }} className={cn("rounded-xl border p-3 text-left transition-colors", freq === k ? "border-primary bg-blue-50" : "bg-white hover:border-primary")}>
                <p className={cn("text-xs font-semibold", freq === k ? "text-primary" : "text-slate-800")}>{l}</p>
                <p className="text-[10px] text-muted-foreground">{d}</p>
              </button>
            ))}
          </div>
          {freq === "custom" && <div className="mt-1 flex flex-wrap items-center gap-2"><span className="text-[11px] text-muted-foreground">Every</span>{[3, 5, 10, 14, 21].map((n) => <Pill key={n} active={interval === n} onClick={() => setInterval(n)}>{n} days</Pill>)}</div>}
        </div>
        {freq !== "flexible" && <MoneyField label="Your contribution" value={contribution} onChange={setContribution} hint={recommended ? `Leave empty to use the recommended ${naira(recommended * 100)}` : "We'll suggest an amount once your rent and date are in"} />}
        <label className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-700">Goal name</span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl border-2 bg-slate-50 px-3 text-xs outline-none focus:border-primary" />
        </label>
        <Button className="h-11 text-xs" disabled={!ready || !preview} loading={pending} onClick={submit}>Start saving</Button>
        <p className="text-[11px] text-muted-foreground">RentKeepa is a savings tool, not a loan, and does not earn interest. You can move your savings to your wallet any time.</p>
      </section>

      <aside className="flex h-fit flex-col gap-3 rounded-2xl bg-primary p-5 text-white lg:sticky lg:top-24">
        <p className="text-[11px] text-white/80">Your plan</p>
        <p className="text-2xl font-semibold">{preview ? naira(preview.recommendedKobo) : "—"}</p>
        <p className="-mt-2 text-[11px] text-white/80">{freq === "custom" ? `every ${interval} days` : PER[freq]}</p>
        <div className="flex flex-col gap-1.5 border-t border-white/20 pt-3 text-[11px]">
          <Row k="Total target" v={r ? naira((r + x) * 100) : "—"} />
          <Row k="Still to save" v={preview ? naira(preview.remainingKobo) : "—"} />
          <Row k="Time to rent" v={preview?.daysRemaining != null ? (preview.daysRemaining < 45 ? `${preview.daysRemaining} days` : `${Math.round(preview.daysRemaining / 30.4375)} months`) : "—"} />
        </div>
        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-white/80"><CalendarClock className="mt-px size-3 shrink-0" /> We remind you on your saving days and when rent is getting close.</p>
      </aside>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-2"><span className="text-white/75">{k}</span><span className="font-semibold">{v}</span></div>;
