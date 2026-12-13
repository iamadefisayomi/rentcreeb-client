import { NextRequest, NextResponse } from "next/server";
import { api, ApiError } from "@/lib/backend";

/**
 * Map search pins for the visible map area. Only known filters are passed on (numbers checked here), so the page
 * can't be used to send arbitrary queries to the API. Answers are cached briefly: the same map view asked twice in a
 * minute costs one backend call.
 */
const GEO = ["minLat", "maxLat", "minLng", "maxLng"];
const NUM = [...GEO, "minPrice", "maxPrice", "beds", "baths"];

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const query: Record<string, string | number> = {};
  for (const k of NUM) {
    const raw = sp.get(k);
    if (raw == null || raw === "") continue;
    const n = Number(raw);
    if (!Number.isFinite(n)) return NextResponse.json({ error: `Bad ${k}` }, { status: 400 });
    // Map edges are rounded so nearby views share a cache entry; prices arrive in naira and the API wants kobo.
    query[k] = k.endsWith("Price") ? Math.round(n * 100) : GEO.includes(k) ? Math.round(n * 1000) / 1000 : Math.min(20, Math.max(0, Math.round(n)));
  }
  if (!GEO.every((k) => k in query)) return NextResponse.json({ error: "Send the map area" }, { status: 400 });
  const type = sp.get("type");
  if (type && /^[a-z_]{2,30}$/.test(type)) query.type = type;
  if (sp.get("verified") === "true") query.verified = "true";
  const period = sp.get("period");
  if (period === "outright" || period === "year" || period === "month") query.period = period;

  try {
    const data = await api("/properties/map", { query, revalidate: 60 });
    return NextResponse.json(data, { headers: { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300" } });
  } catch (err) {
    const e = err as ApiError;
    if (e?.code === "AREA_TOO_BIG") return NextResponse.json({ error: "zoom", pins: [] }, { status: 200 });
    return NextResponse.json({ error: "We couldn't load the map right now.", pins: [] }, { status: 502 });
  }
}
