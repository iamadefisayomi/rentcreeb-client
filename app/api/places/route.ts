import { NextRequest, NextResponse } from "next/server";
import { api } from "@/lib/backend";

/**
 * Place search for the map: states, local governments and neighbourhoods (wards) in Nigeria, with a point to centre
 * the map on. The 560 KB location list stays on the server (fetched once a day); the browser gets at most 8 matches.
 */
type Ward = { name: string; latitude: number; longitude: number };
type State = { state: string; lgas: { name: string; wards: Ward[] }[] };
type Place = { label: string; detail: string; lat: number; lng: number; zoom: number; key: string };

let index: { at: number; places: Place[] } | null = null;

const centre = (ws: Ward[]) => {
  const ok = ws.filter((w) => Number.isFinite(w.latitude) && Number.isFinite(w.longitude));
  if (!ok.length) return null;
  return { lat: ok.reduce((a, w) => a + w.latitude, 0) / ok.length, lng: ok.reduce((a, w) => a + w.longitude, 0) / ok.length };
};
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

async function places(): Promise<Place[]> {
  if (index && Date.now() - index.at < 86_400_000) return index.places;
  const { data } = await api<{ data: State[] }>("/locations/nigeria", { revalidate: 86_400 });
  const out: Place[] = [];
  for (const s of data ?? []) {
    const all = s.lgas.flatMap((l) => l.wards);
    const c = centre(all);
    if (c) out.push({ label: s.state, detail: "State", ...c, zoom: 10, key: norm(s.state) });
    for (const l of s.lgas) {
      const lc = centre(l.wards);
      if (lc) out.push({ label: l.name, detail: `${s.state} State`, ...lc, zoom: 13, key: norm(l.name) });
      for (const w of l.wards) {
        if (Number.isFinite(w.latitude) && Number.isFinite(w.longitude))
          out.push({ label: w.name, detail: `${l.name}, ${s.state}`, lat: w.latitude, lng: w.longitude, zoom: 15, key: norm(w.name) });
      }
    }
  }
  index = { at: Date.now(), places: out };
  return out;
}

export async function GET(req: NextRequest) {
  const q = norm((req.nextUrl.searchParams.get("q") ?? "").slice(0, 60));
  if (q.length < 2) return NextResponse.json({ places: [] });
  try {
    const all = await places();
    const rank = (p: Place) => (p.key === q ? 0 : p.key.startsWith(q) ? 1 : p.key.split(" ").some((w) => w.startsWith(q)) ? 2 : 3);
    const hits = all
      .filter((p) => p.key.includes(q))
      .sort((a, b) => rank(a) - rank(b) || a.zoom - b.zoom || a.label.length - b.label.length)
      .slice(0, 8)
      .map(({ key: _k, ...p }) => p);
    return NextResponse.json({ places: hits }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
  } catch {
    return NextResponse.json({ places: [], error: "Place search is unavailable right now." }, { status: 502 });
  }
}
