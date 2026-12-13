"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { shortNaira, type Box, type Pin, type View } from "./mapShared";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function pinIcon(p: Pin, active: boolean) {
  const cls = active
    ? "background:#1d4ed8;color:#fff;border-color:#1d4ed8;transform:scale(1.12);z-index:1000"
    : "background:#fff;color:#0f172a;border-color:#cbd5e1";
  return L.divIcon({
    className: "",
    iconSize: undefined,
    iconAnchor: [0, 0],
    html: `<span style="${cls};display:inline-flex;align-items:center;gap:3px;translate:-50% -100%;white-space:nowrap;border:1px solid;border-radius:9999px;padding:4px 9px;font:600 11px/1 Poppins,system-ui,sans-serif;box-shadow:0 4px 12px rgba(15,23,42,.18);transition:transform .15s">${p.is_verified ? "&#10003; " : ""}${esc(shortNaira(p.price_kobo))}</span>`,
  });
}

/** Reports the visible area after the map stops moving, and moves the map when the page asks it to. */
function Sync({ onMove, target }: { onMove: (box: Box, view: View) => void; target: View | null }) {
  const map = useMap();
  const report = () => {
    const b = map.getBounds(); const c = map.getCenter();
    onMove({ minLat: b.getSouth(), maxLat: b.getNorth(), minLng: b.getWest(), maxLng: b.getEast() }, { lat: c.lat, lng: c.lng, zoom: map.getZoom() });
  };
  useMapEvents({ moveend: report });
  // First report once the map has its size.
  useEffect(() => { const t = setTimeout(report, 50); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (target) map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.8 }); }, [target, map]);
  return null;
}

export default function MapView({ initial, pins, activeId, onSelect, onMove, target }: {
  initial: View; pins: Pin[]; activeId: string | null; onSelect: (id: string) => void;
  onMove: (box: Box, view: View) => void; target: View | null;
}) {
  const icons = useMemo(() => new Map(pins.map((p) => [p.id, { off: pinIcon(p, false), on: pinIcon(p, true) }])), [pins]);
  return (
    <MapContainer center={[initial.lat, initial.lng]} zoom={initial.zoom} minZoom={6} maxZoom={18} zoomControl={false}
      className="z-0 size-full" attributionControl>
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
      <ZoomButtons />
      <Sync onMove={onMove} target={target} />
      {pins.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={p.id === activeId ? icons.get(p.id)!.on : icons.get(p.id)!.off}
          zIndexOffset={p.id === activeId ? 1000 : 0} title={`${p.title}, ${shortNaira(p.price_kobo)}`} keyboard
          eventHandlers={{ click: () => onSelect(p.id) }} />
      ))}
    </MapContainer>
  );
}

function ZoomButtons() {
  const map = useMap();
  return (
    <div className="absolute bottom-6 right-4 z-[500] flex flex-col overflow-hidden rounded-xl border bg-white shadow-lg">
      <button type="button" aria-label="Zoom in" onClick={() => map.zoomIn()} className="flex size-9 items-center justify-center text-lg text-slate-700 hover:bg-slate-50">+</button>
      <span className="h-px bg-slate-200" />
      <button type="button" aria-label="Zoom out" onClick={() => map.zoomOut()} className="flex size-9 items-center justify-center text-lg text-slate-700 hover:bg-slate-50">−</button>
    </div>
  );
}
