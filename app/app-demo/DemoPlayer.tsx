"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

const CUTS = {
  full: { src: "/videos/rentcreeb-app-demo.mp4", captions: "/videos/rentcreeb-app-demo.en.vtt", label: "Full demo · 1:40" },
  short: { src: "/videos/rentcreeb-app-demo-30s.mp4", captions: "/videos/rentcreeb-app-demo-30s.en.vtt", label: "30-second cut" },
} as const;

const CHAPTERS: [number, string][] = [
  [0, "Real estate should be simpler"],
  [8, "Introducing RentCreeb"],
  [18, "Discover & book inspections"],
  [32, "Landlords & property managers"],
  [45, "Agents, developers, artisans, investors"],
  [58, "RentKeepa"],
  [73, "One connected ecosystem"],
  [85, "Real estate. Simplified."],
];

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The demo video with a full / 30-second switch and chapter links (chapters only for the full cut). */
export default function DemoPlayer() {
  const ref = useRef<HTMLVideoElement>(null);
  const [cut, setCut] = useState<keyof typeof CUTS>("full");
  const [now, setNow] = useState(0);
  const c = CUTS[cut];

  const seek = (t: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = t;
    void v.play();
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(CUTS) as (keyof typeof CUTS)[]).map((k) => (
          <button key={k} type="button" onClick={() => setCut(k)} aria-pressed={cut === k}
            className={cn("rounded-full border px-4 py-1.5 text-xs transition-colors", cut === k ? "border-primary bg-primary text-white" : "border-white/20 text-slate-300 hover:bg-white/10")}>
            {CUTS[k].label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-blue-950/40">
        <video
          key={cut}
          ref={ref}
          className="aspect-video w-full focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-blue-400"
          controls
          playsInline
          preload="metadata"
          poster="/videos/rentcreeb-app-demo-poster.jpg"
          onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
        >
          <source src={c.src} type="video/mp4" />
          <track kind="captions" src={c.captions} srcLang="en" label="English" />
          Your browser can&apos;t play this video. <a href={c.src}>Download it instead</a>.
        </video>
      </div>

      {cut === "full" ? (
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {CHAPTERS.map(([t, label], i) => {
            const active = now >= t && now < (CHAPTERS[i + 1]?.[0] ?? Infinity);
            return (
              <li key={t}>
                <button type="button" onClick={() => seek(t)}
                  className={cn("flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                    active ? "border-primary/60 bg-primary/15 text-white" : "border-white/10 text-slate-400 hover:bg-white/5 hover:text-white")}>
                  <Play className="size-3 shrink-0" />
                  <span className="tabular-nums text-slate-500">{mmss(t)}</span>
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
