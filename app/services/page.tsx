"use client";

import { Fragment, useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight, BadgeCheck, BellRing, Building2, CalendarCheck, ClipboardCheck, FileText, Gavel, Hammer, HandCoins,
  Home, KeyRound, LineChart, Lock, MapPinned, MessagesSquare, PiggyBank, Receipt, ShieldCheck, Smartphone,
  Star, UserCheck, Users, Wallet, Wrench, type LucideIcon,
} from "lucide-react";
import BaseLayout from "@/sections/layout";
import AppDownload from "@/components/AppDownload";
import { Button } from "@/components/ui/button";
import Routes from "@/Routes";

/* ------------------------------------------------------------------ */
/* Reveal: scroll-triggered slide / fade / scale-in (no dependencies)  */
/* ------------------------------------------------------------------ */

type Direction = "up" | "left" | "right" | "scale" | "fade";

const HIDDEN: Record<Direction, string> = {
  up: "translate-y-6 opacity-0",
  left: "-translate-x-8 opacity-0",
  right: "translate-x-8 opacity-0",
  scale: "scale-95 opacity-0",
  fade: "opacity-0",
};

function Reveal({
  children,
  direction = "up",
  delay = 0,
  className = "",
  as = "div",
}: {
  children: ReactNode;
  direction?: Direction;
  delay?: number;
  className?: string;
  as?: "div" | "li";
}) {
  const Tag = as as ElementType;
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
      className={`transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:translate-x-0 motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:transition-none ${
        shown ? "translate-x-0 translate-y-0 scale-100 opacity-100" : HIDDEN[direction]
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

/* Page-scoped CSS so everything lives in this one file */
const PAGE_CSS = `
html { scroll-behavior: smooth; }
@keyframes rc-float {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -24px, 0); }
}
.rc-float { animation: rc-float 9s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .rc-float { animation: none; }
}
`;

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

type Service = { icon: LucideIcon; title: string; body: string };
type Audience = { id: string; kicker: string; title: string; intro: string; services: Service[] };

/** What RentCreeb does, by who it is for. Keep in line with what the app actually offers. */
const AUDIENCES: Audience[] = [
  {
    id: "tenants",
    kicker: "For tenants",
    title: "Find, secure and live in your next home",
    intro: "From the first search to moving in and beyond, RentCreeb keeps every step of renting in one place.",
    services: [
      { icon: MapPinned, title: "Verified listings & map search", body: "Search homes for rent, sale and short let by area, budget and size, on a list or a map, with real photos from verified agents and landlords." },
      { icon: CalendarCheck, title: "Book inspections safely", body: "Pick a date, pay the inspection fee through RentCreeb and confirm the visit with a one-time code. The agent is only paid after the inspection happens." },
      { icon: Wallet, title: "Pay rent your way", body: "Pay rent and fees by card or bank transfer, spread rent into instalments where your landlord allows it, and keep every receipt." },
      { icon: PiggyBank, title: "RentKeepa", body: "Turn a large yearly rent into a structured savings plan: set a rent goal, save daily, weekly or monthly, and see how ready you are before rent is due." },
      { icon: Wrench, title: "Repairs & maintenance", body: "Report a problem with photos, track it to completion, and get it fixed by vetted artisans." },
      { icon: Receipt, title: "Bills & utilities", body: "Buy airtime and data, pay electricity and TV subscriptions without leaving the app." },
      { icon: Users, title: "Roommate matching", body: "Looking to share? Create a roommate profile and find people who fit your budget and lifestyle." },
      { icon: BellRing, title: "Saved searches & alerts", body: "Save what you are looking for and get notified the moment a matching home is listed." },
    ],
  },
  {
    id: "landlords",
    kicker: "For landlords & agents",
    title: "Run your properties without the paperwork",
    intro: "List, let and manage properties, tenants and repairs from one dashboard in the RentCreeb app.",
    services: [
      { icon: Building2, title: "List & market properties", body: "Publish listings with photos, video tours and nearby amenities, and reach tenants across Nigeria. Listings are reviewed before they go live." },
      { icon: UserCheck, title: "Tenant screening", body: "Screen applicants before you hand over the keys, with verified identities and a screening report." },
      { icon: KeyRound, title: "Tenancy management", body: "Create tenancies, lease agreements and renewals, set rent rules and send reminders automatically." },
      { icon: HandCoins, title: "Rent collection & reports", body: "Collect rent online, record offline payments and export reports of income, arrears and transactions." },
      { icon: ClipboardCheck, title: "Condition reports & documents", body: "Record a property's condition at move-in and move-out, and keep leases and documents in one secure place." },
      { icon: Hammer, title: "Repairs with approvals", body: "Receive repair requests, compare artisan quotes, approve the work and pay only when the job is done." },
    ],
  },
  {
    id: "artisans",
    kicker: "For artisans",
    title: "Get steady jobs and get paid on time",
    intro: "Plumbers, electricians, painters, cleaners and more: join a network of vetted professionals.",
    services: [
      { icon: BellRing, title: "Job alerts near you", body: "Receive maintenance jobs in your service areas and choose the ones that suit you." },
      { icon: FileText, title: "Quotes & inspections", body: "Inspect, send a quote and agree on the schedule with the customer inside the app." },
      { icon: Lock, title: "Protected payouts", body: "Job payments are held safely and released to you as soon as the customer approves the work." },
      { icon: Star, title: "Build your reputation", body: "Every completed job earns reviews that help you win more work." },
    ],
  },
  {
    id: "developers",
    kicker: "For developers & investors",
    title: "Bring new projects to the right people",
    intro: "Showcase developments to buyers and investors, or discover projects worth backing.",
    services: [
      { icon: Home, title: "Showcase developments", body: "Present projects with plans, progress and pricing, and receive leads directly." },
      { icon: LineChart, title: "Explore & track investments", body: "Browse development projects, follow their progress and keep your portfolio in one view." },
    ],
  },
];

/** RentKeepa spotlight: wording from the RentKeepa product definition (official description, sections 4, 7 and 14). */
const KEEPA_STEPS = [
  { title: "Set a rent goal", body: "Enter your rent, renewal date and anything extra you need for moving, fees or emergencies." },
  { title: "Get a savings plan", body: "RentKeepa works out how much to save daily, weekly or monthly to be ready in time." },
  { title: "Save and track", body: "Contribute on schedule or whenever you have money, and watch your progress towards the target." },
  { title: "Know your readiness", body: "See what is saved, what is left and whether you are on track, behind or ahead." },
  { title: "Support if you need it", body: "Where available, eligible savers may explore rent financing from a third-party partner, subject to the partner's own assessment and approval." },
];
const KEEPA_IS = ["A rent savings and planning tool", "A clear tracker of your progress towards rent", "A way to build steady saving habits"];
const KEEPA_IS_NOT = ["A loan, or a promise of loan approval", "A lender: any financing comes from a separate partner on its own terms", "A guarantee that you will never fall behind"];

const STEPS = [
  { title: "Search", body: "Find a home that fits your budget and area from verified listings." },
  { title: "Inspect", body: "Book a viewing. Your fee is held safely until the inspection is confirmed with your code." },
  { title: "Move in", body: "Agree terms, pay rent securely and keep your lease and receipts in the app." },
  { title: "Live easy", body: "Save towards next year's rent, pay bills and get repairs done, all in one place." },
];

const TRUST = [
  { icon: BadgeCheck, title: "Verified people", body: "Agents, landlords and artisans verify their identity (NIN) before they can list or take jobs." },
  { icon: ShieldCheck, title: "Protected payments", body: "Payments are processed by Paystack and held by RentCreeb until the agreed condition is met." },
  { icon: MessagesSquare, title: "Genuine reviews", body: "Only tenants who inspected a property through RentCreeb can review it." },
  { icon: Lock, title: "Your data, protected", body: "We handle personal data under the Nigeria Data Protection Act 2023 and never sell it." },
];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ServicesPage() {
  return (
    <BaseLayout>
      <style>{PAGE_CSS}</style>
      <div className="w-full bg-white">
        {/* Hero */}
        <section className="relative w-full overflow-hidden bg-gradient-to-b from-slate-950 to-slate-900 px-4 pb-16 pt-14 md:pb-20 md:pt-20">
          <div aria-hidden className="rc-float pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary/20 blur-3xl" />
          <div aria-hidden className="rc-float pointer-events-none absolute -bottom-32 -left-24 size-80 rounded-full bg-blue-500/10 blur-3xl [animation-delay:-4s]" />

          <div className="relative mx-auto flex w-full max-w-8xl flex-col items-start gap-5">
            <Reveal>
              <p className="text-xs font-medium uppercase text-primary">Our services</p>
            </Reveal>
            <Reveal delay={100}>
              <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">
                Everything you need to rent, manage and maintain a home.
              </h1>
            </Reveal>
            <Reveal delay={200}>
              <p className="max-w-xl text-xs leading-relaxed text-slate-400">
                RentCreeb connects tenants, landlords, agents and artisans in one platform: verified listings, safe inspections and payments, rent savings, tenancy tools and reliable repairs.
              </p>
            </Reveal>
            <Reveal delay={300}>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href={Routes.rent}>
                  <Button className="group h-11 text-xs">
                    Find a home <ArrowRight className="ml-1 size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </Button>
                </Link>
                <a href="#download">
                  <Button variant="outline" className="h-11 border-white/20 bg-transparent text-xs text-white hover:bg-white/10 hover:text-white">
                    <Smartphone className="mr-1 size-3.5" /> Get the app
                  </Button>
                </a>
              </div>
            </Reveal>
            <Reveal delay={400}>
              <nav aria-label="Services by audience" className="flex flex-wrap gap-2 pt-6">
                {AUDIENCES.map((a) => (
                  <a
                    key={a.id}
                    href={`#${a.id}`}
                    className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary hover:text-white"
                  >
                    {a.kicker}
                  </a>
                ))}
              </nav>
            </Reveal>
          </div>
        </section>

        {/* Services by audience (RentKeepa spotlight after the tenants section) */}
        {AUDIENCES.map((a, i) => (
          <Fragment key={a.id}>
            <section id={a.id} className={`w-full scroll-mt-20 px-4 py-14 md:py-20 ${i % 2 ? "bg-slate-50" : "bg-white"}`}>
              <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
                <Reveal direction={i % 2 ? "right" : "left"} className="flex max-w-xl flex-col gap-2">
                  <p className="text-xs font-medium uppercase text-primary">{a.kicker}</p>
                  <h2 className="text-2xl font-semibold text-slate-800">{a.title}</h2>
                  <p className="text-xs leading-relaxed text-muted-foreground">{a.intro}</p>
                </Reveal>

                <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${a.services.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-2"}`}>
                  {a.services.map(({ icon: Icon, title, body }, idx) => (
                    <Reveal key={title} delay={(idx % 4) * 90} className="h-full">
                      <div className="group flex h-full flex-col gap-3 rounded-2xl border bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_-12px_rgba(15,23,42,0.28)]">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-white">
                          <Icon className="size-5" />
                        </span>
                        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">{body}</p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>
            {a.id === "tenants" && <RentKeepaSpotlight />}
          </Fragment>
        ))}

        {/* How renting works */}
        <section className="w-full bg-slate-950 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Reveal className="flex flex-col items-center gap-1 text-center">
              <p className="text-xs font-medium uppercase text-blue-400">How it works</p>
              <h2 className="text-2xl font-semibold text-white md:text-3xl">Renting with RentCreeb</h2>
            </Reveal>
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <Reveal as="li" key={s.title} delay={i * 120} className="h-full">
                  <div className="flex h-full flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:bg-white/10">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">{i + 1}</span>
                    <h3 className="text-sm font-semibold text-white">{s.title}</h3>
                    <p className="text-xs leading-relaxed text-slate-400">{s.body}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Trust */}
        <section className="w-full bg-white px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Reveal className="flex flex-col items-center gap-1 text-center">
              <p className="text-xs font-medium uppercase text-primary">Why RentCreeb</p>
              <h2 className="text-2xl font-semibold text-slate-800 md:text-3xl">Built on trust</h2>
            </Reveal>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TRUST.map(({ icon: Icon, title, body }, i) => (
                <Reveal key={title} direction="scale" delay={i * 100} className="h-full">
                  <div className="group flex h-full flex-col items-center gap-3 rounded-2xl bg-slate-50 p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lg">
                    <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal>
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border bg-slate-50 p-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Gavel className="size-5" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-semibold text-slate-800">Need help with a tenancy agreement?</h3>
                    <p className="text-xs text-muted-foreground">Get guidance on leases, tenant rights and property documents from our legal partners.</p>
                  </div>
                </div>
                <Link href={Routes.legal}>
                  <Button variant="outline" className="group h-10 text-xs">
                    Legal assistance <ArrowRight className="ml-1 size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </Button>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        <AppDownload />
      </div>
    </BaseLayout>
  );
}

function RentKeepaSpotlight() {
  return (
    <section id="rentkeepa" className="relative w-full scroll-mt-20 overflow-hidden bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 py-14 md:py-20">
      <div aria-hidden className="rc-float pointer-events-none absolute -left-20 top-10 size-72 rounded-full bg-primary/15 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-8xl flex-col gap-10">
        <Reveal className="grid items-end gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase text-primary">RentKeepa by RentCreeb</p>
            <h2 className="text-2xl font-semibold text-white md:text-3xl">Rent smarter. Save consistently. Stay housed.</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Many people earn monthly but pay rent yearly. RentKeepa turns that large payment into a structured savings plan, so you prepare all year instead of scrambling when rent is due.
          </p>
        </Reveal>

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {KEEPA_STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} direction="scale" delay={i * 100} className="h-full">
              <div className="flex h-full flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:bg-white/10">
                <span className="text-[11px] font-semibold text-blue-400">Step {i + 1}</span>
                <h3 className="text-sm font-semibold text-white">{s.title}</h3>
                <p className="text-[11px] leading-relaxed text-slate-400">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>

        <div className="grid gap-3 md:grid-cols-2">
          <Reveal direction="left" className="h-full">
            <div className="h-full rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="mb-3 text-xs font-semibold text-white">RentKeepa is</h3>
              <ul className="flex flex-col gap-2">
                {KEEPA_IS.map((t) => (
                  <li key={t} className="flex items-start gap-2 text-[11px] text-slate-300">
                    <BadgeCheck className="mt-px size-3.5 shrink-0 text-emerald-400" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal direction="right" delay={120} className="h-full">
            <div className="h-full rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="mb-3 text-xs font-semibold text-white">RentKeepa is not</h3>
              <ul className="flex flex-col gap-2">
                {KEEPA_IS_NOT.map((t) => (
                  <li key={t} className="flex items-start gap-2 text-[11px] text-slate-300">
                    <span aria-hidden className="mt-px flex size-3.5 shrink-0 items-center justify-center rounded-full border border-slate-500 text-[9px] leading-none text-slate-400">✕</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="flex flex-wrap gap-3">
            <Link href={Routes.rentkeepa}>
              <Button className="group h-10 text-xs">
                Learn about RentKeepa <ArrowRight className="ml-1 size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href={Routes.dashboard.engagement.rentkeepa}>
              <Button variant="outline" className="h-10 border-white/20 bg-transparent text-xs text-white hover:bg-white/10 hover:text-white">
                Create your rent goal
              </Button>
            </Link>
          </div>
        </Reveal>

        <Reveal direction="fade">
          <p className="text-[10px] leading-relaxed text-slate-500">
            RentCreeb is not a lender. Savings and any financing are provided with licensed financial partners under their own terms; financing is optional, subject to availability, eligibility and the partner&apos;s approval, and is never guaranteed.
          </p>
        </Reveal>
      </div>
    </section>
  );
}