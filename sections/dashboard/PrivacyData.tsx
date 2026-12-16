"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Mail, ShieldCheck, SlidersHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { COOKIE_CATEGORIES } from "@/lib/legal";
import { saveConsent } from "@/lib/consent";
import { deleteMyAccount, emailMyData, setPrivacyPrefs, type PrivacyPrefs } from "@/actions/privacy";

type Choice = Pick<PrivacyPrefs, "analytics" | "personalisation" | "marketing">;

function Card({ icon: Icon, title, sub, children, danger }: { icon: typeof ShieldCheck; title: string; sub: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
      <div className="flex gap-3">
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${danger ? "bg-red-50 text-red-600" : "bg-primary/10 text-primary"}`}><Icon className="size-5" /></span>
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          <p className="text-[11px] leading-relaxed text-muted-foreground">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/**
 * Dashboard → Privacy & data. The NDPA 2023 rights in one place: consent for optional uses (saved to the account and
 * this browser), a copy of your data (download or email), and deleting the account.
 */
export default function PrivacyData({ initial }: { initial: PrivacyPrefs | null }) {
  const { setAlert } = useAlert();
  const [prefs, setPrefs] = useState<Choice>({ analytics: !!initial?.analytics, personalisation: !!initial?.personalisation, marketing: !!initial?.marketing });
  const [saving, setSaving] = useState(false);
  const [mailing, setMailing] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  const save = async () => {
    setSaving(true);
    const r = await setPrivacyPrefs(prefs);
    setSaving(false);
    if (!r.success) return setAlert(r.message, "error");
    // This browser follows the account's choice too.
    saveConsent(prefs);
    setAlert("Your choices are saved", "success");
  };
  const mail = async () => {
    setMailing(true);
    const r = await emailMyData();
    setMailing(false);
    setAlert(r.message, r.success ? "success" : "error");
  };
  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    const r = await deleteMyAccount(confirm.trim());
    if (!r.success) { setDeleting(false); return setAlert(r.message, "error"); }
    setAlert(r.message, "success");
    window.location.href = "/";
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <Card icon={SlidersHorizontal} title="Consent for optional uses"
        sub={initial?.decidedAt ? `Last changed ${new Date(initial.decidedAt).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}. Withdrawing consent does not affect what happened before.` : "These are off unless you turn them on. Withdrawing consent does not affect what happened before."}>
        <ul className="grid gap-2">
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
                  checked={prefs[c.key as keyof Choice]} onChange={(e) => setPrefs((p) => ({ ...p, [c.key]: e.target.checked }))} />
              )}
            </li>
          ))}
        </ul>
        <div><Button size="sm" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save my choices"}</Button></div>
      </Card>

      <Card icon={Download} title="Get a copy of your data"
        sub="Everything RentCreeb holds about you — profile, listings, bookings, payments, messages and more — in a standard file (JSON) you can keep or move to another service.">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild><a href="/api/my-data" download><Download className="size-4" /> Download my data</a></Button>
          <Button size="sm" variant="outline" onClick={mail} disabled={mailing}><Mail className="size-4" /> {mailing ? "Sending…" : "Email it to me"}</Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          To correct something, edit your <Link href="/dashboard/account" className="font-medium text-primary hover:underline">profile</Link>, or contact us at enquiry@rentcreeb.com (subject “Data protection”).
          Read the <Link href="/privacy" className="font-medium text-primary hover:underline">Privacy Policy</Link> for all your rights.
        </p>
      </Card>

      <Card icon={Trash2} danger title="Delete your account"
        sub="Your profile is anonymised at once and your identity photos, NIMC record, bank details, documents and saved items are deleted. Payment records are kept for as long as Nigerian law requires. Withdraw any wallet balance first. This cannot be undone.">
        <form onSubmit={remove} className="flex flex-wrap items-center gap-2">
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type DELETE to confirm" aria-label="Type DELETE to confirm"
            className="h-9 w-56 rounded-lg border bg-white px-3 text-xs outline-none focus:border-red-400" />
          <Button size="sm" type="submit" variant="destructive" disabled={deleting || confirm.trim() !== "DELETE"}>{deleting ? "Deleting…" : "Delete my account"}</Button>
        </form>
      </Card>
    </div>
  );
}
