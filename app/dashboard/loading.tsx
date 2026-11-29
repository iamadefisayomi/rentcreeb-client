/** Shown inside the dashboard frame (sidebar stays) while a dashboard page loads. */
export default function Loading() {
  return (
    <div className="flex w-full flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="h-24 animate-pulse rounded-2xl border bg-white" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl border bg-white" />)}
      </div>
      <div className="h-64 animate-pulse rounded-2xl border bg-white" />
    </div>
  );
}
