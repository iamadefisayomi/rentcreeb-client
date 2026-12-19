import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ClipboardCheck, FileSignature, FileText, Gavel, Home, Landmark, Scale, Search, ShieldCheck, type LucideIcon } from "lucide-react";
import BaseLayout from "@/sections/layout";
import LegalRequestForm from "@/sections/legal/LegalRequestForm";
import Routes from "@/Routes";

export const metadata: Metadata = {
  alternates: { canonical: "/legal" },
  title: "Legal Services",
  description:
    "Guidance on tenancy agreements, rent and deposit disputes, notices, property title checks and landlord–tenant rights. RentCreeb connects tenants, landlords and agents with legal professionals.",
};

const SERVICES: [LucideIcon, string, string][] = [
  [FileSignature, "Tenancy agreements", "Have a tenancy agreement drafted or reviewed so the rent, duration, deposit, repairs and renewal terms are clear before anyone signs."],
  [Scale, "Rent & deposit disputes", "Guidance when there is disagreement over rent increases, arrears, service charges or the return of a caution deposit."],
  [AlertTriangle, "Notices & eviction", "Understand notices to quit and recovery of premises, the notice periods that apply, and the right steps for tenants and landlords."],
  [Search, "Title & ownership checks", "Check that the person letting or selling a property has the right to do so before you pay."],
  [Landmark, "Landlord–tenant rights", "Plain-language guidance on what tenants and landlords are each responsible for under Nigerian tenancy law."],
  [ShieldCheck, "Agent & listing complaints", "Report a misleading listing, an unauthorised agent or a suspected scam so we can investigate and act."],
];

const STEPS = [
  ["Tell us what you need", "Send a request with the details of your situation. It takes a few minutes."],
  ["We review it", "Our team reads your request and, where it needs a lawyer, matches you with a legal partner."],
  ["Get guidance", "You are contacted with next steps, usually within 2–3 business days. Any fees are agreed with the professional before work starts."],
];

const IN_APP: [LucideIcon, string, string][] = [
  [FileText, "Lease agreements", "Create and sign tenancy agreements in the app."],
  [ClipboardCheck, "Condition reports", "Record a property's condition at move-in and move-out."],
  [Home, "Documents in one place", "Keep leases, receipts and notices safe."],
];

export default function LegalPage() {
  return (
    <BaseLayout>
      <div className="w-full bg-white">
        <section className="w-full bg-gradient-to-br from-slate-950 to-slate-900 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col items-start gap-4">
            <p className="text-xs font-medium uppercase text-primary">Legal services</p>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">Rent with confidence, and with the right advice.</h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-400">
              Tenancy agreements, disputes, notices and property checks can be stressful. RentCreeb helps tenants, landlords and agents get clear guidance and connects them with legal professionals when they need one.
            </p>
            <a href="#request" className="mt-1 inline-flex h-11 items-center rounded-md bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90">Request legal support</a>
          </div>
        </section>

        <section className="w-full px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <div className="flex max-w-xl flex-col gap-2">
              <p className="text-xs font-medium uppercase text-primary">What we help with</p>
              <h2 className="text-2xl font-semibold text-slate-800">Support across the rental journey</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map(([Icon, t, b]) => (
                <div key={t} className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                  <h3 className="text-sm font-semibold text-slate-800">{t}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full bg-slate-950 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <div className="flex flex-col items-center gap-1 text-center">
              <p className="text-xs font-medium uppercase text-blue-400">How it works</p>
              <h2 className="text-2xl font-semibold text-white md:text-3xl">Three simple steps</h2>
            </div>
            <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STEPS.map(([t, b], i) => (
                <li key={t} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-5">
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">{i + 1}</span>
                  <h3 className="text-sm font-semibold text-white">{t}</h3>
                  <p className="text-xs leading-relaxed text-slate-400">{b}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="request" className="w-full scroll-mt-20 bg-slate-50 px-4 py-14 md:py-20">
          <div className="mx-auto grid w-full max-w-8xl items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <LegalRequestForm />
            <aside className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-amber-900"><Gavel className="size-4" /> Please note</h3>
                <p className="text-[11px] leading-relaxed text-amber-900/80">
                  RentCreeb is not a law firm and does not give legal advice or represent anyone in court. We provide general information and connect you with independent legal professionals, who are responsible for their own advice. Nothing on this page is legal advice.
                </p>
                <p className="text-[11px] leading-relaxed text-amber-900/80">
                  If you are in danger or facing an unlawful eviction right now, contact the police or a lawyer immediately.
                </p>
              </div>
              <div className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
                <h3 className="text-xs font-semibold text-slate-800">Tools in the RentCreeb app</h3>
                <ul className="flex flex-col gap-3">
                  {IN_APP.map(([Icon, t, b]) => (
                    <li key={t} className="flex items-start gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
                      <span><span className="block text-xs font-medium text-slate-800">{t}</span><span className="text-[11px] text-muted-foreground">{b}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="px-1 text-[11px] text-muted-foreground">
                Prefer email? Write to <a href="mailto:legal@rentcreeb.com" className="font-medium text-primary hover:underline">legal@rentcreeb.com</a>. See also our <Link href={Routes.terms} className="font-medium text-primary hover:underline">Terms of Service</Link>.
              </p>
            </aside>
          </div>
        </section>
      </div>
    </BaseLayout>
  );
}
