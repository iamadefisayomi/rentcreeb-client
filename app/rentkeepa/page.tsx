import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle, ArrowRight, BadgeCheck, BarChart3, Calculator, CalendarClock, Check, Flag, HandCoins, History,
  Landmark, Lock, PiggyBank, Repeat, ShieldCheck, Smartphone, Gauge, TrendingUp, Wallet, X, type LucideIcon,
} from "lucide-react";
import BaseLayout from "@/sections/layout";
import AppDownload from "@/components/AppDownload";
import { Button } from "@/components/ui/button";
import { FAQ } from "@/lib/legal";
import Routes from "@/Routes";

export const metadata: Metadata = {
  title: "RentKeepa: rent smarter, save consistently, stay housed | RentCreeb",
  description:
    "RentKeepa by RentCreeb helps tenants plan ahead, save consistently and prepare for rent without last-minute financial scrambling. Set a rent goal, follow a flexible savings plan and track your rent readiness.",
};

/** RentKeepa landing page. Copy follows the RentKeepa product definition (sections 1–5, 7, 8, 10, 14, 18, 19). */
const PROBLEMS: [LucideIcon, string, string][] = [
  [HandCoins, "Large rent payments", "Tenants are often expected to pay a full year of rent at once."],
  [PiggyBank, "Inconsistent savings", "It is hard to set money aside specifically for the next rent."],
  [CalendarClock, "Rent-day pressure", "Renewal dates arrive and people scramble for funds."],
  [AlertTriangle, "Borrowing under pressure", "Last-minute, expensive or informal loans to meet the deadline."],
  [Calculator, "No clear plan", "No target, no plan and no idea how much to save each week or month."],
  [History, "Limited financial history", "Good saving habits are rarely captured in a useful way."],
];

const STEPS: [LucideIcon, string, string][] = [
  [Flag, "Set a rent goal", "Enter your current or expected rent, your renewal date and your savings target."],
  [Calculator, "Create a savings plan", "RentKeepa calculates how much to save daily, weekly or monthly."],
  [TrendingUp, "Save and track progress", "Contribute towards your rent and watch your progress towards the target."],
  [Gauge, "Build financial readiness", "See how prepared you are for your upcoming rent, honestly."],
  [Landmark, "Explore rent support if needed", "Eligible savers may be referred to third-party financial partners, subject to their own assessment and approval."],
];

const FEATURES: [LucideIcon, string, string][] = [
  [Flag, "Rent goals", "Rent amount, how often you pay, your due date, what you have already saved and extras like moving costs, agency or legal fees, a deposit or an emergency buffer."],
  [Repeat, "Flexible plans", "Save daily, weekly, monthly, every few days, or whenever you have money. Built for salary earners and irregular earners alike."],
  [BarChart3, "A clear dashboard", "Rent target, total saved, remaining balance, progress, due date, days remaining, recommended savings and your status, all on one screen."],
  [History, "Full savings history", "Every deposit, withdrawal and rent payment with its date, amount, reference and status: pending, successful, failed, reversed or cancelled."],
  [Gauge, "Rent readiness", "More than a percentage: RentKeepa weighs your target, savings, time left, the rate you need and how consistently you save."],
  [CalendarClock, "Helpful reminders", "Saving reminders, milestone celebrations, a gentle nudge if you fall behind and a countdown as rent approaches."],
];

const SCENARIOS = [
  { who: "Salary earner", body: "Rent is ₦1,200,000 a year, due in 12 months. RentKeepa recommends ₦100,000 a month, reminds them on payday and shows they are on track. At renewal, most or all of the rent is ready." },
  { who: "Irregular income", body: "A self-employed tenant pays ₦900,000 a year. With a flexible plan they save ₦20,000, ₦50,000 or ₦100,000 whenever money comes in, and always see what is left." },
  { who: "Falling behind", body: "₦300,000 saved of ₦1,500,000 with three months left. RentKeepa says so plainly, shows the amount needed to catch up, and offers realistic options." },
];

const IS = ["A rent savings and planning product", "A rent budgeting tool", "A savings progress tracker", "A financial preparation tool", "A platform for structured savings habits", "A possible gateway to partner financial services", "A rent-readiness solution"];
const IS_NOT = ["A guaranteed rent loan", "A promise of loan approval", "A credit bureau", "A guarantee you will never fall behind", "A lender by default", "A source of free money", "A replacement for responsible financial decisions"];

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export default function RentKeepaPage() {
  const faq = FAQ.find((g) => g.title === "RentKeepa")?.items ?? [];
  return (
    <BaseLayout>
      <div className="w-full bg-white">
        {/* Hero (§18 official description) */}
        <section className="w-full bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 pb-16 pt-14 md:pb-20 md:pt-20">
          <div className="mx-auto grid w-full max-w-8xl items-center gap-10 md:grid-cols-[minmax(0,1fr)_380px]">
            <div className="flex flex-col items-start gap-5">
              <p className="text-xs font-medium uppercase text-primary">RentKeepa by RentCreeb</p>
              <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">Rent smarter. Save consistently. Stay housed.</h1>
              <p className="max-w-xl text-xs leading-relaxed text-slate-400">
                RentKeepa is a rent savings and financial preparation solution that helps tenants plan ahead, save consistently and prepare for rent without the pressure of last-minute financial scrambling. It turns a large payment into a structured savings plan.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href={Routes.dashboard.engagement.rentkeepa}><Button className="h-11 text-xs">Create your rent goal <ArrowRight className="ml-1 size-3.5" /></Button></Link>
                <a href="#download"><Button variant="outline" className="h-11 border-white/20 bg-transparent text-xs text-white hover:bg-white/10 hover:text-white"><Smartphone className="mr-1 size-3.5" /> Get the app</Button></a>
              </div>
            </div>
            <ReadinessExample />
          </div>
        </section>

        {/* The problem (§2) */}
        <section className="w-full px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Title kicker="The problem" title="Most people earn monthly. Rent is due yearly." body="That mismatch creates financial pressure, forces last-minute borrowing and sometimes puts housing at risk. RentKeepa exists to help you prepare before it becomes urgent." />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PROBLEMS.map(([Icon, t, b]) => <Card key={t} icon={Icon} title={t} body={b} />)}
            </div>
          </div>
        </section>

        {/* Vision & mission (§3) */}
        <section className="w-full bg-slate-50 px-4 py-12">
          <div className="mx-auto grid w-full max-w-8xl gap-4 md:grid-cols-3">
            {[
              ["Vision", "To make rent a predictable and manageable financial obligation rather than a yearly financial crisis."],
              ["Mission", "To empower tenants to plan, save, track and prepare for rent through accessible savings tools, disciplined habits, transparent insights and responsible access to support where available."],
              ["Our philosophy", "Rent should not be something you start worrying about only when the landlord asks for it. It should be something you prepare for continuously."],
            ].map(([t, b]) => (
              <div key={t} className="flex flex-col gap-2 rounded-2xl border bg-white p-5">
                <h3 className="text-xs font-semibold uppercase text-primary">{t}</h3>
                <p className="text-xs leading-relaxed text-slate-700">{b}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works (§4) */}
        <section className="w-full bg-slate-950 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Title kicker="How it works" title="From rent goal to rent ready" dark />
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {STEPS.map(([Icon, t, b], i) => (
                <li key={t} className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <span className="flex items-center gap-2 text-[11px] font-semibold text-primary"><Icon className="size-4" /> Step {i + 1}</span>
                  <h3 className="text-sm font-semibold text-white">{t}</h3>
                  <p className="text-[11px] leading-relaxed text-slate-400">{b}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features (§5, §9) */}
        <section className="w-full px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Title kicker="What you get" title="Everything you need to be ready for rent" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(([Icon, t, b]) => <Card key={t} icon={Icon} title={t} body={b} />)}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[[Wallet, "Withdraw any time", "Move savings to your RentCreeb wallet, then to your bank."], [ShieldCheck, "Paid securely", "Deposits are processed by Paystack."], [Lock, "Your data, your consent", "We never share your savings data with a lender without your explicit consent."]].map(([Icon, t, b]) => {
                const I = Icon as LucideIcon;
                return (
                  <div key={t as string} className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                    <I className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div><p className="text-xs font-semibold text-slate-800">{t as string}</p><p className="text-[11px] text-muted-foreground">{b as string}</p></div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Scenarios (§10) */}
        <section className="w-full bg-slate-50 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Title kicker="Real situations" title="RentKeepa fits the way you earn" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {SCENARIOS.map((s) => (
                <div key={s.who} className="flex flex-col gap-2 rounded-2xl border bg-white p-5">
                  <h3 className="text-sm font-semibold text-slate-800">{s.who}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Is / is not (§14) + not a lender (§7) + data (§8) */}
        <section className="w-full px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Title kicker="Clear and honest" title="What RentKeepa is, and what it is not" />
            <div className="grid gap-4 md:grid-cols-2">
              <List title="RentKeepa is" items={IS} good />
              <List title="RentKeepa is not" items={IS_NOT} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2 rounded-2xl border bg-slate-50 p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Landmark className="size-4 text-primary" /> Rent financing: RentCreeb is not the lender</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  In future, eligible savers who still fall short may be able to explore rent financing from a licensed third-party lender. The lender alone decides eligibility, amount, interest, fees and repayment terms, and you repay the lender under your agreement with them. RentCreeb does not guarantee loans or approval and does not cover repayments. Saving with RentKeepa does not automatically qualify you. This option is not available yet.
                </p>
              </div>
              <div className="flex flex-col gap-2 rounded-2xl border bg-slate-50 p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><BadgeCheck className="size-4 text-primary" /> How we treat your savings data</h3>
                <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                  <li>We tell you what is shared, with whom and why.</li>
                  <li>Your savings data goes to a lender only with your explicit consent.</li>
                  <li>We do not share unrelated information.</li>
                  <li>Your savings history is not a credit score.</li>
                </ul>
                <Link href={Routes.privacy} className="text-[11px] font-medium text-primary hover:underline">Read our Privacy Policy</Link>
              </div>
            </div>
            <p className="text-center text-xs font-medium text-slate-700">
              RentKeepa’s purpose is to help you save enough to pay rent yourself, so you depend less on borrowing.
            </p>
          </div>
        </section>

        {/* FAQ: same answers as the app */}
        {faq.length > 0 && (
          <section className="w-full bg-slate-50 px-4 py-14 md:py-20">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
              <Title kicker="Questions" title="RentKeepa FAQ" />
              <div className="flex flex-col divide-y rounded-2xl border bg-white">
                {faq.map((f) => (
                  <details key={f.q} className="group px-5 py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-slate-800">
                      {f.q}<span className="text-primary transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="w-full px-4 py-12">
          <div className="mx-auto flex w-full max-w-8xl flex-col items-center gap-4 text-center">
            <h2 className="text-2xl font-semibold text-slate-800">RentKeepa: prepare for rent, one step at a time.</h2>
            <Link href={Routes.dashboard.engagement.rentkeepa}><Button className="h-11 text-xs">Create your rent goal <ArrowRight className="ml-1 size-3.5" /></Button></Link>
          </div>
        </section>

        <AppDownload />
      </div>
    </BaseLayout>
  );
}

/** §5.5 rent readiness example, as a card. */
function ReadinessExample() {
  const target = 1_200_000, saved = 720_000;
  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white p-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-800">Rent readiness</p>
        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-primary">Example</span>
      </div>
      <div>
        <p className="text-[11px] text-muted-foreground">Annual rent target</p>
        <p className="text-sm font-semibold text-slate-800">{naira(target)}</p>
      </div>
      <div>
        <p className="text-[11px] text-muted-foreground">Saved so far</p>
        <p className="text-2xl font-semibold text-slate-900">{naira(saved)}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-[60%] rounded-full bg-primary" /></div>
        <p className="mt-1 text-[11px] text-muted-foreground">60% of rent target reached</p>
      </div>
      <div className="grid grid-cols-3 gap-2 border-t pt-3">
        {[["Remaining", naira(target - saved)], ["Time to rent", "4 months"], ["Suggested", `${naira(120_000)}/mo`]].map(([k, v]) => (
          <div key={k}><p className="text-[10px] text-muted-foreground">{k}</p><p className="text-xs font-semibold text-slate-800">{v}</p></div>
        ))}
      </div>
    </div>
  );
}

function Title({ kicker, title, body, dark }: { kicker: string; title: string; body?: string; dark?: boolean }) {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <p className="text-xs font-medium uppercase text-primary">{kicker}</p>
      <h2 className={`text-2xl font-semibold md:text-3xl ${dark ? "text-white" : "text-slate-800"}`}>{title}</h2>
      {body && <p className={`text-xs leading-relaxed ${dark ? "text-slate-400" : "text-muted-foreground"}`}>{body}</p>}
    </div>
  );
}

function Card({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="text-xs leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

function List({ title, items, good }: { title: string; items: string[]; good?: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border p-5">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <ul className="flex flex-col gap-2">
        {items.map((t) => (
          <li key={t} className="flex items-start gap-2 text-xs text-slate-700">
            {good ? <Check className="mt-px size-3.5 shrink-0 text-emerald-600" /> : <X className="mt-px size-3.5 shrink-0 text-slate-400" />}{t}
          </li>
        ))}
      </ul>
    </div>
  );
}
