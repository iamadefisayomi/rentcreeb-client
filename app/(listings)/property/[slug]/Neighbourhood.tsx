"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { NearbyCategory, NearbyPlace } from "@/actions/properties";

/** The backend's place categories, in the design's order and wording. */
const CATEGORIES: { key: NearbyCategory; label: string; singular: string }[] = [
  { key: "education", label: "Education", singular: "School" },
  { key: "healthcare", label: "Healthcare", singular: "Healthcare" },
  { key: "transport", label: "Transport", singular: "Transport" },
  { key: "markets", label: "Shopping", singular: "Shopping" },
  { key: "religious", label: "Religious Centers", singular: "Religious center" },
  { key: "security", label: "Security & Safety", singular: "Security" },
  { key: "utilities", label: "Utilities & Services", singular: "Utility" },
];

/** "Neighbourhood": places near the listing, grouped by category (data from the listing's nearby places). */
export default function Neighbourhood({ places, area }: { places: NearbyPlace[]; area: string }) {
  const counts = useMemo(() => {
    const c = new Map<NearbyCategory, number>();
    places.forEach((p) => c.set(p.category, (c.get(p.category) ?? 0) + 1));
    return c;
  }, [places]);
  const available = CATEGORIES.filter((c) => counts.has(c.key));
  const [active, setActive] = useState<NearbyCategory>(available[0]?.key ?? "education");
  const current = CATEGORIES.find((c) => c.key === active)!;
  const list = places.filter((p) => p.category === active);

  return (
    <section className="flex w-full flex-col gap-5 rounded-2xl border border-[#dbdffb] bg-[#fbfcff] p-5 md:p-6" aria-labelledby="neighbourhood-title">
      <div className="flex flex-col gap-1">
        <h2 id="neighbourhood-title" className="text-sm font-semibold text-[#1c1d38]">Neighbourhood</h2>
        <p className="text-xs text-[#585b8b]">
          Explore amenities and facilities around this property{area ? <> in <span className="capitalize">{area}</span></> : null}
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Place categories">
        {available.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={active === c.key}
            onClick={() => setActive(c.key)}
            className={cn(
              "rounded-full px-3 py-2 text-[11px] font-medium leading-none transition-colors",
              active === c.key ? "bg-primary text-[#fbfcff]" : "bg-[#ebf2ff] text-[#1c1d38] hover:bg-[#dde8ff]",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col" role="tabpanel">
        <div className="flex items-center justify-between py-2">
          <h3 className="text-xs font-semibold text-[#1c1d38]">{current.label}</h3>
          <span className="rounded-full bg-[#1c1d38] px-2.5 py-1.5 text-[10px] font-medium leading-none text-[#fbfcff]">
            {list.length} {list.length === 1 ? "place" : "places"}
          </span>
        </div>

        {list.map((p) => (
          <div key={p.id} className="flex flex-col gap-2.5 border-t border-[#dbdffb] py-3.5">
            <div className="flex items-start gap-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1 leading-snug">
                <p className="text-xs font-semibold text-[#323460]">{p.name}</p>
                <p className="text-[11px] text-[#585b8b]">{current.singular}</p>
              </div>
              {p.rating != null && (
                <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-primary py-1 pl-1.5 pr-2 text-[11px] font-medium leading-none text-[#fbfcff]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/property-detail/star-white.svg" alt="" width={14} height={14} className="size-3" />
                  {p.rating.toFixed(1)}
                </span>
              )}
            </div>
            {p.distanceKm != null && (
              <span className="flex items-center gap-1 text-[11px] leading-none text-[#65699a]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/property-detail/location-small.svg" alt="" width={16} height={16} className="size-3.5" />
                {p.distanceKm < 1 ? `${Math.round(p.distanceKm * 1000)}m away` : `${+p.distanceKm.toFixed(1)}km away`}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
