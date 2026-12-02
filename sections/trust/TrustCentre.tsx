import Link from "next/link";
import { CheckCircle2, Circle, Info, ShieldCheck } from "lucide-react";
import type { ListingTrust, TrustLevel } from "@/actions/trust";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

function Row({ l }: { l: TrustLevel }) {
  return (
    <li className="flex gap-2.5">
      {l.achieved ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 size-4 shrink-0 text-slate-300" />}
      <div className="flex flex-col gap-0.5">
        <p className={l.achieved ? "text-xs font-medium text-slate-800" : "text-xs font-medium text-slate-500"}>{l.label}</p>
        <p className="text-[11px] text-muted-foreground">{l.detail}</p>
        <details className="text-[10px] text-amber-700"><summary className="cursor-pointer list-none text-[10px] text-primary"><Info className="mr-0.5 inline size-3" />What this means</summary>{l.limits}</details>
      </div>
    </li>
  );
}

/** Trust Centre for a listing (master plan §13): exactly what RentCreeb checked about the listing and the lister. */
export default function TrustCentre({ trust, title }: { trust: ListingTrust | null; title?: string }) {
  if (!trust) return null;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck className="size-4 text-primary" />Trust Centre</h2>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">This listing</p>
      <ul className="flex flex-col gap-3">{trust.listing.map((l) => <Row key={l.key} l={l} />)}</ul>
      <p className="text-[11px] text-muted-foreground">Listed {when(trust.listedSince)} · last updated {when(trust.lastUpdated)}</p>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">The lister</p>
      <ul className="flex flex-col gap-3">{trust.owner.filter((l) => l.key !== "registered").map((l) => <Row key={l.key} l={l} />)}</ul>
      {trust.openReports > 0 && <p className="rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">{trust.openReports} reported concern{trust.openReports === 1 ? " is" : "s are"} being looked at by RentCreeb.</p>}
      <p className="text-[11px] text-muted-foreground">{trust.disclaimer}</p>
      <Link href={`/contact-us?topic=${encodeURIComponent(`Concern about the listing "${title ?? ""}"`)}`} className="self-start text-[11px] font-medium text-red-600 hover:underline">Report a concern</Link>
    </section>
  );
}

/** Achieved levels as small badges (profiles). */
export function TrustBadges({ levels }: { levels: TrustLevel[] | null | undefined }) {
  const got = (levels ?? []).filter((l) => l.achieved && l.key !== "registered");
  if (!got.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {got.map((l) => <span key={l.key} title={`${l.detail}. ${l.limits}`} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700"><CheckCircle2 className="size-3" />{l.label}</span>)}
    </div>
  );
}
