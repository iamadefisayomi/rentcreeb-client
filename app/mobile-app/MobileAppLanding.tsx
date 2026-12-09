"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence, MotionConfig, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform,
  type MotionValue,
} from "framer-motion";
import {
  ArrowRight, BadgeCheck, Building2, CalendarCheck, Compass, Download, Hammer, HandCoins, KeyRound, Moon,
  PiggyBank, ShieldCheck, Sparkles, Sun, TrendingUp, UserPlus, Users, Wallet, Wrench, type LucideIcon,
} from "lucide-react";
import { StoreButtons } from "@/components/AppDownload";
import { cn } from "@/lib/utils";
import Routes from "@/Routes";

/* Every phone screen on this page is a real render of the RentCreeb app (demo data), in /public/mobile-app. */
const shot = (name: string) => `/mobile-app/${name}.webp`;

/* ------------------------------------------------------------------ */
/* Phone frame                                                         */
/* ------------------------------------------------------------------ */

function Phone({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative aspect-[390/844] rounded-[2.4rem] bg-slate-950 p-[7px] shadow-2xl shadow-indigo-950/40 ring-1 ring-white/10", className)}>
      <div className="relative h-full w-full overflow-hidden rounded-[2rem] bg-white">
        <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 300px, 60vw" className="object-cover" priority={priority} />
        <span aria-hidden className="absolute left-1/2 top-[9px] h-[22px] w-[30%] -translate-x-1/2 rounded-full bg-slate-950" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

const AUDIENCES = [
  { word: "tenants", color: "from-sky-300 to-cyan-200" },
  { word: "landlords", color: "from-amber-200 to-orange-300" },
  { word: "agents", color: "from-fuchsia-300 to-pink-300" },
  { word: "artisans", color: "from-lime-200 to-emerald-300" },
  { word: "investors", color: "from-violet-300 to-indigo-200" },
];

const CHIPS: { icon: LucideIcon; title: string; sub: string; tint: string; pos: string; delay: number }[] = [
  { icon: BadgeCheck, title: "Verified property", sub: "Checked by RentCreeb", tint: "bg-emerald-500", pos: "left-0 top-[18%] md:-left-6", delay: 0.9 },
  { icon: CalendarCheck, title: "Inspection booked", sub: "Saturday, 10:00", tint: "bg-pink-500", pos: "right-0 top-[8%] md:-right-4", delay: 1.15 },
  { icon: PiggyBank, title: "₦500,000 saved", sub: "RentKeepa · on track", tint: "bg-amber-500", pos: "left-2 bottom-[16%] md:-left-10", delay: 1.4 },
  { icon: Wrench, title: "Artisan assigned", sub: "Plumbing · 4.9 ★", tint: "bg-violet-500", pos: "right-0 bottom-[26%] md:-right-8", delay: 1.65 },
];

function Blob({ className, x, y, d }: { className: string; x: number[]; y: number[]; d: number }) {
  return (
    <motion.div aria-hidden className={cn("pointer-events-none absolute rounded-full blur-3xl", className)}
      animate={{ x, y }} transition={{ duration: d, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }} />
  );
}

function Hero() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % AUDIENCES.length), 2200);
    return () => clearInterval(t);
  }, [reduce]);

  // Phones lean towards the pointer.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });
  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const back = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const backY = useTransform(sy, [-0.5, 0.5], [-10, 10]);
  const front = useTransform(sx, [-0.5, 0.5], [22, -22]);
  const frontY = useTransform(sy, [-0.5, 0.5], [14, -14]);
  const a = AUDIENCES[i];

  return (
    <section onPointerMove={onMove} className="relative isolate w-full overflow-hidden bg-[#1B1464] px-4 pb-20 pt-14 md:pb-28 md:pt-20">
      <Blob className="-left-32 -top-32 size-[28rem] bg-blue-500/60" x={[0, 80]} y={[0, 60]} d={14} />
      <Blob className="right-[-10rem] top-10 size-[30rem] bg-fuchsia-500/50" x={[0, -70]} y={[0, 90]} d={17} />
      <Blob className="bottom-[-12rem] left-1/3 size-[30rem] bg-amber-400/40" x={[0, 60]} y={[0, -50]} d={19} />
      <Blob className="bottom-0 right-1/4 size-72 bg-emerald-400/40" x={[0, -40]} y={[0, -70]} d={12} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.12)_1px,transparent_0)] [background-size:26px_26px]" />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col items-start gap-5">
          <motion.span initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
            <Sparkles className="size-3.5 text-amber-300" /> The RentCreeb app · iPhone & Android
          </motion.span>

          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="text-3xl font-semibold leading-tight text-white md:text-5xl md:leading-[1.1]">
            Real estate, simplified.
            <br />
            <span className="bg-gradient-to-r from-amber-200 via-pink-200 to-sky-200 bg-clip-text text-transparent">Now in your pocket.</span>
          </motion.h1>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="flex items-center gap-2 text-sm text-indigo-100 md:text-base">
            <span>Made for</span>
            <span className="relative inline-flex h-7 min-w-[7.5rem] items-center overflow-hidden md:h-8" aria-live="polite">
              <AnimatePresence mode="wait">
                <motion.span key={a.word} initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className={cn("bg-gradient-to-r bg-clip-text font-semibold text-transparent", a.color)}>
                  {a.word}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>

          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.35 }}
            className="max-w-md text-xs leading-relaxed text-indigo-100/80 md:text-sm">
            Find verified homes, book inspections, pay rent, save towards next year with RentKeepa and get repairs done by vetted artisans. One app for everyone in real estate.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.5 }} className="flex flex-col gap-3 pt-1">
            <StoreButtons />
            <p className="flex items-center gap-1.5 text-[11px] text-indigo-200/80"><ShieldCheck className="size-3.5 text-emerald-300" /> Free to download · ID-verified community · Protected payments</p>
          </motion.div>
        </div>

        {/* Fanned phones */}
        <div className="relative mx-auto h-[440px] w-full max-w-[460px] md:h-[560px]">
          <motion.div style={{ x: back, y: backY }} className="absolute left-0 top-10 w-[42%] md:top-14">
            <motion.div initial={{ opacity: 0, rotate: -14, x: 60 }} animate={{ opacity: 1, rotate: -9, x: 0 }} transition={{ duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}>
              <Phone src={shot("explore")} alt="Discover screen: search verified homes with filters" />
            </motion.div>
          </motion.div>
          <motion.div style={{ x: back, y: backY }} className="absolute right-0 top-10 w-[42%] md:top-14">
            <motion.div initial={{ opacity: 0, rotate: 14, x: -60 }} animate={{ opacity: 1, rotate: 9, x: 0 }} transition={{ duration: 0.9, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}>
              <Phone src={shot("property")} alt="Property screen: photos, price and features of a verified home" />
            </motion.div>
          </motion.div>
          <motion.div style={{ x: front, y: frontY }} className="absolute left-[25%] top-0 z-[5] w-[50%]">
            <motion.div initial={{ opacity: 0, y: 80 }} animate={{ opacity: 1, y: [0, -10, 0] }}
              transition={{ opacity: { duration: 0.6, delay: 0.2 }, y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 } }}>
              <Phone src={shot("tenant-home")} alt="Tenant home screen: current rent, RentKeepa savings and quick actions" priority className="shadow-[0_40px_80px_-20px_rgba(236,72,153,0.45)]" />
            </motion.div>
          </motion.div>

          {CHIPS.map(({ icon: Icon, title, sub, tint, pos, delay }) => (
            <motion.div key={title} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay }}
              className={cn("absolute z-10 hidden items-center gap-2.5 rounded-2xl bg-white/95 p-2.5 pr-4 shadow-xl shadow-indigo-950/30 backdrop-blur sm:flex", pos)}>
              <span className={cn("flex size-8 items-center justify-center rounded-xl text-white", tint)}><Icon className="size-4" /></span>
              <span className="flex flex-col leading-tight">
                <span className="text-[11px] font-semibold text-slate-900">{title}</span>
                <span className="text-[10px] text-slate-500">{sub}</span>
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Marquee strip                                                       */
/* ------------------------------------------------------------------ */

const STRIP = ["Verified listings", "Inspections", "Rent payments", "RentKeepa savings", "Shortlets", "Co-tenancy", "Repairs & artisans", "Tenant management", "Leads & deals", "Off-plan projects", "Chat", "Receipts"];
const STRIP_COLORS = ["bg-sky-400", "bg-pink-400", "bg-amber-400", "bg-emerald-400", "bg-violet-400", "bg-orange-400"];

function Strip() {
  const items = [...STRIP, ...STRIP];
  return (
    <div className="relative w-full overflow-hidden border-y border-indigo-100 bg-white py-4">
      <motion.div className="flex w-max gap-3" animate={{ x: ["0%", "-50%"] }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }}>
        {items.map((t, k) => (
          <span key={k} className="flex items-center gap-2 whitespace-nowrap rounded-full bg-slate-50 px-4 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200/70">
            <span className={cn("size-2 rounded-full", STRIP_COLORS[k % STRIP_COLORS.length])} />{t}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll story: one sticky phone, the screen changes with each step   */
/* ------------------------------------------------------------------ */

const STEPS: { icon: LucideIcon; kicker: string; title: string; body: string; img: string; alt: string; grad: string; tint: string }[] = [
  { icon: Compass, kicker: "Discover", title: "Find homes that are really there", body: "Search by area, budget and type. Listings carry a Verified badge once RentCreeb has checked them, and you can save searches to get alerts when something new fits.", img: "explore", alt: "Discover screen with verified listings", grad: "from-sky-400 to-blue-600", tint: "text-sky-600 bg-sky-50" },
  { icon: Building2, kicker: "Look closer", title: "Every detail before you visit", body: "Photos, rooms, amenities, nearby places and reviews from people who inspected before you, all on one screen.", img: "property", alt: "Property detail screen", grad: "from-violet-500 to-fuchsia-500", tint: "text-violet-600 bg-violet-50" },
  { icon: CalendarCheck, kicker: "Inspect", title: "Book an inspection in a few taps", body: "Pick in-person or a live video walkthrough, choose a date and pay the inspection fee in the app. Your payment is protected until the inspection happens.", img: "book", alt: "Book inspection screen with calendar", grad: "from-pink-500 to-rose-500", tint: "text-pink-600 bg-pink-50" },
  { icon: Wallet, kicker: "Pay", title: "Rent, bills and receipts in one wallet", body: "Pay rent, buy electricity and data, and keep every receipt. See exactly what is due and when.", img: "wallet", alt: "Wallet screen", grad: "from-amber-400 to-orange-500", tint: "text-amber-600 bg-amber-50" },
  { icon: PiggyBank, kicker: "Save", title: "Be ready for rent day with RentKeepa", body: "Set a rent goal, save daily, weekly or monthly, and watch your progress. When it's time, pay your rent straight from your savings.", img: "rentsave", alt: "RentKeepa savings screen", grad: "from-emerald-400 to-teal-600", tint: "text-emerald-600 bg-emerald-50" },
  { icon: Wrench, kicker: "Fix", title: "Repairs, tracked from report to done", body: "Report a problem with photos and follow every step as a verified artisan is assigned, gets to work and finishes the job.", img: "maint", alt: "Repair tracking screen", grad: "from-orange-400 to-red-500", tint: "text-orange-600 bg-orange-50" },
];

function Story() {
  const [active, setActive] = useState(0);
  const s = STEPS[active];
  return (
    <section className="relative w-full bg-gradient-to-b from-white via-indigo-50/40 to-white px-4 py-16 md:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <Heading kicker="Meet the app" title="Your whole rental journey, one app" body="From the first search to the day you renew. Scroll through what the app does for you." />

        <div className="grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-20">
          <ol className="flex flex-col">
            {STEPS.map((st, k) => (
              <motion.li key={st.title} onViewportEnter={() => setActive(k)} viewport={{ amount: 0.6, margin: "-10% 0px -30% 0px" }}
                className="flex flex-col gap-5 py-6 lg:min-h-[62vh] lg:justify-center">
                <motion.div initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.5 }}
                  className={cn("flex max-w-md flex-col gap-3 transition-opacity duration-500 lg:opacity-40", active === k && "lg:opacity-100")}>
                  <span className={cn("inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide", st.tint)}>
                    <st.icon className="size-3.5" /> {String(k + 1).padStart(2, "0")} · {st.kicker}
                  </span>
                  <h3 className="text-xl font-semibold text-slate-900 md:text-2xl">{st.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-600 md:text-sm">{st.body}</p>
                </motion.div>
                {/* Small screens: the phone sits under each step. */}
                <div className={cn("relative mx-auto w-[62%] max-w-[260px] rounded-[2.8rem] bg-gradient-to-br p-4 lg:hidden", st.grad)}>
                  <Phone src={shot(st.img)} alt={st.alt} />
                </div>
              </motion.li>
            ))}
          </ol>

          <div className="relative hidden lg:block">
            <div className="sticky top-24 flex h-[calc(100vh-8rem)] max-h-[760px] items-center justify-center">
              <div className="relative w-full" style={{ maxWidth: "calc((100vh - 13rem) * 0.462)" }}>
                <AnimatePresence mode="popLayout">
                  <motion.div key={s.grad} aria-hidden initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.6 }}
                    className={cn("absolute -inset-8 rounded-[3.5rem] bg-gradient-to-br blur-[2px]", s.grad)} />
                </AnimatePresence>
                <div className="relative">
                  <AnimatePresence mode="wait">
                    <motion.div key={s.img} initial={{ opacity: 0, y: 30, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -30, rotate: 2 }} transition={{ duration: 0.45, ease: "easeOut" }}>
                      <Phone src={shot(s.img)} alt={s.alt} />
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div className="absolute -right-10 top-1/2 flex -translate-y-1/2 flex-col gap-2">
                  {STEPS.map((st, k) => (
                    <span key={st.img} className={cn("w-1.5 rounded-full transition-all duration-300", k === active ? "h-8 bg-slate-900" : "h-1.5 bg-slate-300")} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Roles                                                               */
/* ------------------------------------------------------------------ */

const ROLES: { key: string; label: string; icon: LucideIcon; img: string; title: string; points: string[]; bg: string; chip: string }[] = [
  { key: "tenant", label: "Tenants", icon: KeyRound, img: "tenant-home", title: "Your home, rent and savings at a glance", points: ["See what's due and pay rent in a tap", "Save towards next year with RentKeepa", "Request repairs and follow them live", "Shortlets, co-tenancy and roommates"], bg: "from-sky-500 via-blue-600 to-indigo-700", chip: "bg-sky-400" },
  { key: "landlord", label: "Landlords & managers", icon: Building2, img: "landlord", title: "Every property under control", points: ["Occupancy, income and rent collection", "Tenants, leases and renewals", "Send reminders and record payments", "Maintenance tickets with vetted artisans"], bg: "from-amber-400 via-orange-500 to-rose-500", chip: "bg-amber-300" },
  { key: "agent", label: "Agents", icon: Users, img: "agent", title: "Run your agency from your phone", points: ["List properties and track performance", "Leads, inspections and offers", "Earnings and reviews in one place", "Get booked by verified tenants"], bg: "from-fuchsia-500 via-pink-500 to-rose-500", chip: "bg-pink-300" },
  { key: "artisan", label: "Artisans", icon: Hammer, img: "artisan", title: "Jobs near you, paid safely", points: ["Job alerts in your service areas", "Send quotes and manage your calendar", "Payment held safely until the work is done", "Build your rating and verified badge"], bg: "from-emerald-400 via-teal-500 to-cyan-600", chip: "bg-emerald-300" },
  { key: "investor", label: "Investors", icon: TrendingUp, img: "investor", title: "Off-plan and rental projects, tracked", points: ["Browse projects from verified developers", "Reserve units and follow construction", "Your portfolio and holdings in one view", "Projections clearly marked, never promised"], bg: "from-violet-600 via-indigo-600 to-blue-700", chip: "bg-violet-300" },
];

function Roles() {
  const [k, setK] = useState(0);
  const r = ROLES[k];
  return (
    <section className="w-full px-4 py-16 md:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <Heading kicker="One app, every role" title="Built for everyone in real estate" body="Sign up as the role that fits you and the app shapes itself around your work." />

        <div role="tablist" aria-label="Choose a role" className="flex flex-wrap gap-2">
          {ROLES.map((x, n) => (
            <button key={x.key} role="tab" type="button" aria-selected={n === k} onClick={() => setK(n)}
              className={cn("relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors", n === k ? "text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200")}>
              {n === k && <motion.span layoutId="role-pill" className={cn("absolute inset-0 rounded-full bg-gradient-to-r", x.bg)} transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
              <x.icon className="relative size-4" /><span className="relative">{x.label}</span>
            </button>
          ))}
        </div>

        <div className={cn("relative overflow-hidden rounded-[2rem] bg-gradient-to-br p-6 transition-colors duration-500 md:p-12", r.bg)}>
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-white/15 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 left-10 size-72 rounded-full bg-black/10 blur-2xl" />
          <AnimatePresence mode="wait">
            <motion.div key={r.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
              className="relative grid items-center gap-10 md:grid-cols-[1fr_280px]">
              <div className="flex flex-col gap-5 text-white">
                <motion.h3 initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 }} className="max-w-md text-2xl font-semibold leading-snug md:text-3xl">{r.title}</motion.h3>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {r.points.map((p, n) => (
                    <motion.li key={p} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12 + n * 0.07 }}
                      className="flex items-start gap-2.5 rounded-2xl bg-white/15 p-3 text-xs font-medium backdrop-blur-sm">
                      <span className={cn("mt-1 size-2 shrink-0 rounded-full", r.chip)} />{p}
                    </motion.li>
                  ))}
                </ul>
              </div>
              <motion.div initial={{ y: 60, opacity: 0, rotate: 6 }} animate={{ y: 0, opacity: 1, rotate: 3 }} transition={{ type: "spring", stiffness: 120, damping: 16 }}
                className="mx-auto w-[70%] max-w-[260px] md:w-full">
                <Phone src={shot(r.img)} alt={`${r.label} home screen in the RentCreeb app`} />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* RentKeepa band                                                      */
/* ------------------------------------------------------------------ */

function RentKeepaBand() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const up = useTransform(scrollYProgress, [0, 1], [80, -80]);
  const down = useTransform(scrollYProgress, [0, 1], [-40, 60]);
  return (
    <section ref={ref} className="relative w-full overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 px-4 py-16 md:py-24">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.25),transparent_40%),radial-gradient(circle_at_80%_90%,rgba(250,204,21,0.35),transparent_45%)]" />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 md:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.6 }} className="flex flex-col items-start gap-4 text-white">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide"><PiggyBank className="size-3.5" /> RentKeepa</span>
          <h2 className="text-2xl font-semibold leading-snug md:text-4xl">Rent day, without the scramble.</h2>
          <p className="max-w-md text-xs leading-relaxed text-emerald-50 md:text-sm">
            Set your rent goal and a plan that fits your income. RentKeepa shows how ready you are, nudges you to stay on track and lets you pay rent straight from your savings.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {["Daily, weekly or monthly", "Track your progress", "Pay rent from savings"].map((t) => (
              <span key={t} className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium ring-1 ring-white/30">{t}</span>
            ))}
          </div>
          <Link href={Routes.rentkeepa} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-emerald-700 shadow-lg transition-transform hover:-translate-y-0.5">
            Learn about RentKeepa <ArrowRight className="size-3.5" />
          </Link>
          <p className="text-[10px] text-emerald-50/80">RentKeepa is a savings and planning tool, not a loan.</p>
        </motion.div>
        <div className="relative mx-auto flex h-[460px] w-full max-w-[440px] items-center justify-center md:h-[540px]">
          <motion.div style={{ y: up }} className="absolute left-0 w-[52%]"><Phone src={shot("rentsave")} alt="RentKeepa plan screen with progress" /></motion.div>
          <motion.div style={{ y: down }} className="absolute right-0 top-14 w-[48%]"><Phone src={shot("rentdash")} alt="Rent and savings dashboard" /></motion.div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Screen gallery: two rows drifting in opposite directions            */
/* ------------------------------------------------------------------ */

const ROW_A = ["intro", "tenant-home", "explore", "property", "book", "wallet", "services", "stays"];
const ROW_B = ["landlord", "agent", "artisan", "investor", "findartisans", "maint", "rentsave", "rentdash"];
const LABELS: Record<string, string> = {
  intro: "Welcome", "tenant-home": "Tenant home", explore: "Discover", property: "Property", book: "Book inspection", wallet: "Wallet", services: "Services", stays: "Shortlets",
  landlord: "Landlord overview", agent: "Agent dashboard", artisan: "Artisan home", investor: "Investor home", findartisans: "Hire an artisan", maint: "Repair tracking", rentsave: "RentKeepa", rentdash: "Rent & savings",
};

function GalleryRow({ items, dir, speed }: { items: string[]; dir: 1 | -1; speed: number }) {
  const list = [...items, ...items];
  return (
    <div className="relative w-full overflow-hidden">
      <motion.div className="flex w-max gap-6 px-3" animate={{ x: dir === 1 ? ["0%", "-50%"] : ["-50%", "0%"] }} transition={{ duration: speed, repeat: Infinity, ease: "linear" }}>
        {list.map((id, n) => (
          <figure key={n} className="group flex w-[170px] shrink-0 flex-col items-center gap-3 md:w-[200px]" aria-hidden={n >= items.length}>
            <div className="w-full transition-transform duration-300 group-hover:-translate-y-2 group-hover:rotate-1">
              <Phone src={shot(id)} alt={n >= items.length ? "" : `${LABELS[id]} screen`} />
            </div>
            <figcaption className="text-[11px] font-medium text-indigo-100">{LABELS[id]}</figcaption>
          </figure>
        ))}
      </motion.div>
    </div>
  );
}

function Gallery() {
  return (
    <section className="relative w-full overflow-hidden bg-[#120C45] py-16 md:py-24">
      <div aria-hidden className="pointer-events-none absolute -left-40 top-0 size-[30rem] rounded-full bg-fuchsia-600/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-40 bottom-0 size-[30rem] rounded-full bg-sky-500/30 blur-3xl" />
      <div className="relative mx-auto mb-10 flex w-full max-w-6xl flex-col gap-2 px-4">
        <p className="text-xs font-medium uppercase tracking-wide text-pink-300">Take a look around</p>
        <h2 className="text-2xl font-semibold text-white md:text-3xl">Screens straight from the app</h2>
        <p className="max-w-xl text-xs leading-relaxed text-indigo-200/80 md:text-sm">Every screen here is rendered from the real RentCreeb app, shown with demo data.</p>
      </div>
      <div className="relative flex flex-col gap-10 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <GalleryRow items={ROW_A} dir={1} speed={60} />
        <GalleryRow items={ROW_B} dir={-1} speed={70} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Light / dark comparison                                             */
/* ------------------------------------------------------------------ */

const THEME_SHOTS = [
  { id: "tenant-home", label: "Home" },
  { id: "explore", label: "Discover" },
  { id: "property", label: "Property" },
  { id: "rentsave", label: "RentKeepa" },
];

function LightDark() {
  const [pos, setPos] = useState(50);
  const [n, setN] = useState(0);
  const id = THEME_SHOTS[n].id;
  return (
    <section className="w-full bg-gradient-to-b from-white to-indigo-50/60 px-4 py-16 md:py-24">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Heading kicker="Light or dark" title="Easy on the eyes, day and night" body="RentCreeb follows your phone's appearance, or you can pick light or dark in Settings. Drag the slider to compare." />
          <div className="flex flex-wrap gap-2">
            {THEME_SHOTS.map((t, k) => (
              <button key={t.id} type="button" onClick={() => setN(k)} aria-pressed={k === n}
                className={cn("rounded-full px-4 py-1.5 text-xs font-medium transition-colors", k === n ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50")}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-[72%] max-w-[300px]">
          <div aria-hidden className="absolute -inset-10 rounded-full bg-gradient-to-br from-amber-300 via-pink-400 to-indigo-500 opacity-50 blur-3xl" />
          <div className="relative aspect-[390/844] rounded-[2.4rem] bg-slate-950 p-[7px] shadow-2xl ring-1 ring-white/10">
            <div className="relative h-full w-full overflow-hidden rounded-[2rem]">
              <Image src={shot(id)} alt={`${THEME_SHOTS[n].label} in light mode`} fill sizes="300px" className="object-cover" />
              <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
                <Image src={shot(`dark-${id}`)} alt={`${THEME_SHOTS[n].label} in dark mode`} fill sizes="300px" className="object-cover" />
              </div>
              <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.4)]" style={{ left: `${pos}%` }}>
                <span className="absolute left-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-0.5 rounded-full bg-white text-slate-900 shadow-lg">
                  <Moon className="size-3.5" /><Sun className="size-3.5 text-amber-500" />
                </span>
              </div>
              <span aria-hidden className="absolute left-1/2 top-[9px] h-[22px] w-[30%] -translate-x-1/2 rounded-full bg-slate-950" />
              <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Compare dark and light mode"
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Trust                                                               */
/* ------------------------------------------------------------------ */

const TRUST: { icon: LucideIcon; title: string; body: string; c: string }[] = [
  { icon: BadgeCheck, title: "Verified people", body: "Agents, landlords and artisans go through identity checks, and verified profiles carry a badge.", c: "from-sky-400 to-blue-600" },
  { icon: ShieldCheck, title: "Protected payments", body: "Inspection and job payments are held safely until the service happens.", c: "from-emerald-400 to-teal-600" },
  { icon: HandCoins, title: "Clear money trail", body: "Every payment gets a receipt, and your history stays in sync across devices.", c: "from-amber-400 to-orange-500" },
  { icon: Sparkles, title: "Scam alerts", body: "Built-in tips and reporting help you spot and avoid rental scams.", c: "from-pink-500 to-fuchsia-600" },
];

function Trust() {
  return (
    <section className="w-full px-4 py-16 md:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <Heading kicker="Peace of mind" title="Safety built into every step" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, body, c }, k) => (
            <motion.div key={title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.5, delay: k * 0.08 }}
              whileHover={{ y: -6 }} className="flex flex-col gap-3 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm shadow-indigo-100">
              <span className={cn("flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md", c)}><Icon className="size-5" /></span>
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
              <p className="text-xs leading-relaxed text-slate-600">{body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Download                                                            */
/* ------------------------------------------------------------------ */

const START: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Download, title: "Download", body: "Get RentCreeb free from the App Store or Google Play." },
  { icon: UserPlus, title: "Sign up", body: "Create your account and choose the role that fits you." },
  { icon: BadgeCheck, title: "Get verified", body: "Verify your identity once to unlock bookings and payments." },
];

function DownloadCta() {
  return (
    <section id="download" className="w-full scroll-mt-20 px-4 pb-20 md:pb-28">
      <motion.div initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6 }}
        className="relative mx-auto w-full max-w-6xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-blue-600 via-violet-600 to-fuchsia-600 px-6 py-12 md:px-14 md:py-16">
        <Blob className="-left-24 -top-24 size-80 bg-amber-300/50" x={[0, 50]} y={[0, 40]} d={11} />
        <Blob className="-bottom-32 right-10 size-96 bg-cyan-300/40" x={[0, -60]} y={[0, -30]} d={13} />
        <div className="relative grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col items-start gap-5 text-white">
            <h2 className="text-2xl font-semibold leading-snug md:text-4xl">Get RentCreeb on your phone today.</h2>
            <p className="max-w-md text-xs leading-relaxed text-indigo-100 md:text-sm">Your account works across the app and rentcreeb.com, so you can start on one and carry on with the other.</p>
            <StoreButtons />
            <ol className="mt-4 grid w-full gap-3 sm:grid-cols-3">
              {START.map(({ icon: Icon, title, body }, k) => (
                <motion.li key={title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + k * 0.12 }}
                  className="flex flex-col gap-1.5 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-sm">
                  <span className="flex items-center gap-2 text-xs font-semibold"><span className="flex size-6 items-center justify-center rounded-full bg-white text-[11px] text-violet-700">{k + 1}</span><Icon className="size-4" />{title}</span>
                  <span className="text-[11px] leading-relaxed text-indigo-100">{body}</span>
                </motion.li>
              ))}
            </ol>
          </div>
          <div className="relative mx-auto h-[380px] w-full max-w-[340px] md:h-[440px]">
            <motion.div initial={{ rotate: -16, x: 30, opacity: 0 }} whileInView={{ rotate: -10, x: 0, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.2 }} className="absolute left-0 top-10 w-[54%]">
              <Phone src={shot("intro")} alt="RentCreeb welcome screen" />
            </motion.div>
            <motion.div initial={{ rotate: 16, x: -30, opacity: 0 }} whileInView={{ rotate: 8, x: 0, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.35 }} className="absolute right-0 top-0 w-[54%]">
              <Phone src={shot("stays")} alt="Shortlets screen" />
            </motion.div>
          </div>
        </div>
      </motion.div>
      <p className="mx-auto mt-6 max-w-6xl text-center text-[11px] text-slate-500">
        App screens show demo data. Want the full walkthrough? <Link href={Routes.appDemo} className="font-medium text-primary hover:underline">Watch the app demo</Link>.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Heading({ kicker, title, body }: { kicker: string; title: string; body?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.5 }} className="flex max-w-2xl flex-col gap-2">
      <p className="bg-gradient-to-r from-blue-600 via-fuchsia-600 to-orange-500 bg-clip-text text-xs font-semibold uppercase tracking-wide text-transparent">{kicker}</p>
      <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">{title}</h2>
      {body ? <p className="text-xs leading-relaxed text-slate-600 md:text-sm">{body}</p> : null}
    </motion.div>
  );
}

/** Scroll progress bar across the top of the page. */
function Progress({ p }: { p: MotionValue<number> }) {
  return <motion.div aria-hidden style={{ scaleX: p }} className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-gradient-to-r from-sky-400 via-fuchsia-500 to-amber-400" />;
}

export default function MobileAppLanding() {
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full bg-white">
        <Progress p={p} />
        <Hero />
        <Strip />
        <Story />
        <Roles />
        <RentKeepaBand />
        <Gallery />
        <LightDark />
        <Trust />
        <DownloadCta />
      </div>
    </MotionConfig>
  );
}
