/** Placeholder cards while a listings page loads (same shape as the property card). */
export default function ListingsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-4 px-3 py-6 md:grid-cols-3" aria-busy="true" aria-label="Loading properties">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-4 rounded-[22px] bg-[#fbfcff] px-2 pb-6 pt-2 shadow-[0px_0px_50px_0px_rgba(94,97,135,0.12)]">
          <div className="h-[200px] animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="flex flex-col gap-2 px-3">
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-200/70" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200/60" />
            <div className="mt-2 h-3 w-full animate-pulse rounded bg-slate-200/50" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-slate-200/50" />
          </div>
          <div className="mx-3 mt-2 flex items-center justify-between border-t border-slate-100 pt-4">
            <div className="h-5 w-28 animate-pulse rounded bg-slate-200/70" />
            <div className="size-[52px] animate-pulse rounded-full bg-slate-200/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
