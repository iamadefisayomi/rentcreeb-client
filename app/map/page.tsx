import { Suspense } from "react";
import MapSearch from "./MapSearch";

export default function MapPage() {
  return (
    <Suspense fallback={<div className="h-[calc(100dvh-4rem)] w-full animate-pulse bg-slate-100" />}>
      <MapSearch />
    </Suspense>
  );
}
