/** Placeholder cards while a listings page loads (same shape as the property card). */
export default function ListingsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="flex w-full flex-col gap-4" aria-busy="true" aria-label="Loading properties">
      <div className="h-6 w-40 animate-pulse rounded bg-slate-200/70" />
      <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 overflow-hidden rounded-3xl border bg-white pb-5">
            <div className="aspect-[4/3] w-full animate-pulse bg-slate-200/70" />
            <div className="mx-4 h-5 w-1/3 animate-pulse rounded bg-slate-200/70" />
            <div className="mx-4 h-3.5 w-2/3 animate-pulse rounded bg-slate-200/60" />
            <div className="mx-4 h-3 w-1/2 animate-pulse rounded bg-slate-200/50" />
            <div className="mx-4 mt-2 flex gap-1.5 border-t border-slate-100 pt-3">
              {[0, 1, 2].map((k) => <div key={k} className="h-5 w-14 animate-pulse rounded-full bg-slate-200/60" />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
