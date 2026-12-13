"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Edit these freely. "\n" forces a line break. The first slide is what renders on the server (good for SEO / LCP). */
const SLIDES = [
  {
    headline: "A Better Way to Rent.\nA Smarter Way to Manage.",
    sub: "Rentcreeb brings property discovery, property management,\nmaintenance services, and rent savings together in one\ndigital ecosystem for a better rental experience",
  },
  {
    headline: "Find A Home\nYou'll Actually Love.",
    sub: "Search verified listings by area, budget and size, and book\ninspections with your fee held safely until the visit\nis confirmed with your code.",
  },
  {
    headline: "Save Towards Rent.\nStay Housed.",
    sub: "RentKeepa turns a large yearly rent into a simple savings\nplan, so you prepare all year instead of scrambling\nwhen rent is due.",
  },
  {
    headline: "Manage Properties\nWithout The Paperwork.",
    sub: "Collect rent, screen tenants, fix repairs with vetted artisans\nand keep every lease and receipt in one place.",
  },
];

type Phase = "hold" | "erase" | "typeHeadline" | "typeSub";

const HOLD_MS = 10000; // how long a finished message stays on screen

// Typing speeds (ms per step). Raise a number to make that part slower.
const HEADLINE_TYPE_MS = 115; // base delay per headline character
const HEADLINE_JITTER_MS = 80; // random extra delay so it feels human
const SUB_TYPE_MS = 49; // delay per sub-text character
const ERASE_MS = 45; // delay per erase step

const CSS = `
@keyframes hc-blink { 0%, 50% { opacity: 1; } 50.01%, 100% { opacity: 0; } }
.hc-caret { animation: hc-blink 1s linear infinite; }
@media (prefers-reduced-motion: reduce) { .hc-caret { display: none; } }
`;

export default function HeroTypewriter({ headlineClassName = "" }: { headlineClassName?: string }) {
  const [index, setIndex] = useState(0);
  const [hLen, setHLen] = useState(SLIDES[0].headline.length);
  const [sLen, setSLen] = useState(SLIDES[0].sub.length);
  const [phase, setPhase] = useState<Phase>("hold");
  const [reduced, setReduced] = useState(false);

  const slide = SLIDES[index];

  // Respect reduced-motion: swap messages without typing.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // The typing state machine: hold -> erase -> type headline -> type sub -> hold
  useEffect(() => {
    if (reduced) {
      const id = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), HOLD_MS + 1500);
      return () => clearInterval(id);
    }

    let t: ReturnType<typeof setTimeout> | undefined;

    switch (phase) {
      case "hold":
        t = setTimeout(() => setPhase("erase"), HOLD_MS);
        break;

      case "erase":
        if (hLen === 0 && sLen === 0) {
          t = setTimeout(() => {
            setIndex((i) => (i + 1) % SLIDES.length);
            setPhase("typeHeadline");
          }, 250);
        } else {
          t = setTimeout(() => {
            setSLen((n) => Math.max(0, n - 3));
            setHLen((n) => Math.max(0, n - 1));
          }, ERASE_MS);
        }
        break;

      case "typeHeadline":
        if (hLen < slide.headline.length) {
          t = setTimeout(() => setHLen((n) => n + 1), HEADLINE_TYPE_MS + Math.random() * HEADLINE_JITTER_MS);
        } else {
          t = setTimeout(() => setPhase("typeSub"), 450);
        }
        break;

      case "typeSub":
        if (sLen < slide.sub.length) {
          t = setTimeout(() => setSLen((n) => Math.min(slide.sub.length, n + 1)), SUB_TYPE_MS);
        } else {
          setPhase("hold");
        }
        break;
    }

    return () => clearTimeout(t);
  }, [phase, hLen, sLen, slide, reduced]);

  const jumpTo = (i: number) => {
    if (i === index && phase !== "hold") return;
    setIndex(i);
    setHLen(0);
    setSLen(0);
    setPhase("typeHeadline");
  };

  const headline = reduced ? slide.headline : slide.headline.slice(0, hLen);
  const sub = reduced ? slide.sub : slide.sub.slice(0, sLen);
  const caretOnHeadline = !reduced && (phase === "erase" || phase === "typeHeadline");
  const caretOnSub = !reduced && (phase === "typeSub" || phase === "hold");

  const headlineStyles = `${headlineClassName} whitespace-pre-line text-5xl font-medium capitalize leading-tight text-white md:text-7xl`;
  const subStyles = "whitespace-pre-line text-sm font-light text-white";

  return (
    <div className="flex flex-col gap-4">
      <style>{CSS}</style>

      {/* Headline: all variants are stacked invisibly so the box keeps the tallest height (no layout jump) */}
      <div className="grid">
        {SLIDES.map((s) => (
          <div key={s.headline} aria-hidden className={cn(headlineStyles, "invisible col-start-1 row-start-1")}>
            {s.headline}
          </div>
        ))}
        <h1
          aria-label={slide.headline.replace(/\n/g, " ")}
          className={cn(headlineStyles, "col-start-1 row-start-1")}
        >
          <span aria-hidden>
            {headline}
            {caretOnHeadline && (
              <span className="hc-caret ml-1 inline-block h-[0.8em] w-[3px] translate-y-[0.06em] rounded-full bg-primary align-baseline" />
            )}
          </span>
        </h1>
      </div>

      {/* Sub text */}
      <div className="grid">
        {SLIDES.map((s) => (
          <p key={s.sub} aria-hidden className={cn(subStyles, "invisible col-start-1 row-start-1")}>
            {s.sub}
          </p>
        ))}
        <p className={cn(subStyles, "col-start-1 row-start-1")}>
          <span aria-hidden>
            {sub}
            {caretOnSub && (
              <span className="hc-caret ml-0.5 inline-block h-[1em] w-[2px] translate-y-[0.15em] bg-white/80" />
            )}
          </span>
          <span className="sr-only">{slide.sub.replace(/\n/g, " ")}</span>
        </p>
      </div>

      {/* Message dots */}
      <div className="flex items-center pt-1">
        {SLIDES.map((s, i) => (
          <button
            key={s.headline}
            type="button"
            aria-label={`Show message ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
            onClick={() => jumpTo(i)}
            className="group flex h-6 min-w-6 items-center justify-center rounded-full"
          >
            <span
              aria-hidden
              className={cn(
                "block h-1.5 rounded-full transition-all duration-500",
                i === index ? "w-6 bg-primary" : "w-1.5 bg-white/40 group-hover:bg-white/70",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}