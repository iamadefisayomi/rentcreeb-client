/** Types and helpers shared by the map page and the Leaflet map (kept apart so the page doesn't load Leaflet on the server). */
export type Pin = {
  id: string; title: string; area: string | null; price_kobo: number; price_period: string | null;
  bedrooms: number | null; bathrooms: number | null; property_type: string | null; is_verified: boolean;
  lat: number; lng: number; cover: string | null;
};
export type View = { lat: number; lng: number; zoom: number };
export type Box = { minLat: number; maxLat: number; minLng: number; maxLng: number };

/** ₦2.4M / ₦850k: short enough for a map pin. */
export function shortNaira(kobo: number) {
  const n = Math.round((Number(kobo) || 0) / 100);
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `₦${Math.round(n / 1_000)}k`;
  return `₦${n}`;
}

