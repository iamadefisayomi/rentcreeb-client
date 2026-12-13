"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import { CalendarCheck, ClipboardCheck, ExternalLink, Eye, Home, Loader2, MapPin, MoreVertical, Pause, PenLine, Play, Plus, Search, Send, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import Routes from "@/Routes";
import { KIND_INFO, LISTING_STATUS, kindLabel, listingKind, perSuffix, typeLabel } from "@/lib/listing";
import { deleteListing, getListingReport, pauseListing, resumeListing, submitListing, type ListingReport, type MyListing } from "@/actions/listings";
import PromoteButton from "@/sections/promotions/PromoteDialog";
import CdnImg from "@/components/CdnImg";
import { propertyPath } from "@/lib/listingUrl";

type Tab = "all" | "active" | "pending" | "paused" | "rejected";
const MATCH: Record<Tab, (p: MyListing) => boolean> = {
  all: () => true,
  active: (p) => p.status === "approved" || p.status === "rented",
  pending: (p) => p.status === "pending" || p.status === "unlisted",
  paused: (p) => p.status === "paused",
  rejected: (p) => p.status === "rejected",
};
const TAB_LABEL: Record<Tab, string> = { all: "All", active: "Active", pending: "Pending & drafts", paused: "Paused", rejected: "Needs changes" };
const naira = (k: number) => `₦${Math.round((k || 0) / 100).toLocaleString("en-NG")}`;
const editHref = (id: string) => `/dashboard/tools/properties/edit/${id}`;

/** My Properties: the same listings, statuses and actions as the app's My Listings (pause, resume, publish, delete, review report). */
export default function MyListings({ listings, error }: { listings: MyListing[]; error?: string }) {
  const router = useRouter();
  const { setAlert } = useAlert();
  const [all, setAll] = useState(listings);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [report, setReport] = useState<{ listing: MyListing; data: ListingReport | null } | null>(null);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return all.filter(MATCH[tab]).filter((p) => !term || [p.title, p.area, p.city, p.address].some((x) => x?.toLowerCase().includes(term)));
  }, [all, tab, q]);
  const live = all.filter(MATCH.active).length;
  const views = all.reduce((n, p) => n + (p.viewsThisWeek || 0), 0);
  const bookings = all.reduce((n, p) => n + (p.bookingsCount || 0), 0);

  const setStatus = (id: string, status: string) => setAll((x) => x.map((p) => (p.id === id ? { ...p, status } : p)));
  const act = async (p: MyListing) => {
    setBusy(p.id);
    const r = p.status === "approved" ? await pauseListing(p.id) : p.status === "paused" ? await resumeListing(p.id) : await submitListing(p.id);
    setBusy(null);
    if (!r.success) {
      setAlert(r.message, "error");
      if (r.code === "SUBSCRIPTION_REQUIRED" || r.code === "LISTING_LIMIT_REACHED") router.push(Routes.dashboard["professional tools"]["my plan"]);
      else if (r.code === "VERIFICATION_REQUIRED") router.push(Routes.dashboard["account management"].verification);
      else if (r.code === "DRAFT_INCOMPLETE") router.push(editHref(p.id));
      return;
    }
    setAlert(r.message ?? "Done", "success");
    setStatus(p.id, p.status === "approved" ? "paused" : p.status === "paused" ? "approved" : "pending");
  };
  const remove = async (p: MyListing) => {
    if (!window.confirm(`Delete “${p.title}”? It is removed from search and your listings. Payment and booking history are kept.`)) return;
    setBusy(p.id);
    const r = await deleteListing(p.id);
    setBusy(null);
    setAlert(r.message ?? "", r.success ? "success" : "error");
    if (r.success) setAll((x) => x.filter((y) => y.id !== p.id));
  };
  const openReport = async (p: MyListing) => {
    setReport({ listing: p, data: null });
    const r = await getListingReport(p.id);
    if (!r.success) { setReport(null); return setAlert(r.message, "error"); }
    setReport({ listing: p, data: r.data });
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border bg-white p-5">
        <div>
          <h1 className="text-base font-semibold text-slate-800">My properties</h1>
          <p className="text-[11px] text-muted-foreground">Manage your listings. They are the same listings you see in the RentCreeb app.</p>
        </div>
        <Button asChild className="h-10 text-xs"><Link href={Routes.dashboard["professional tools"]["add new properties"]}><Plus className="mr-1 size-3.5" />Add a property</Link></Button>
        <div className="grid w-full grid-cols-3 gap-2">
          {[["Live listings", live, Home], ["Views this week", views, Eye], ["Inspections booked", bookings, CalendarCheck]].map(([l, v, I]: any) => (
            <div key={l} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <span className="hidden size-8 items-center justify-center rounded-lg bg-primary/10 text-primary sm:flex"><I className="size-4" /></span>
              <span><span className="block text-sm font-semibold text-slate-800">{v.toLocaleString()}</span><span className="block text-[10px] text-muted-foreground">{l}</span></span>
            </div>
          ))}
        </div>
      </div>

      {error && <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{error}</p>}

      <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(MATCH) as Tab[]).map((k) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={cn("rounded-full px-3 py-1.5 text-[11px] font-medium", tab === k ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
                {TAB_LABEL[k]} <span className="opacity-70">({all.filter(MATCH[k]).length})</span>
              </button>
            ))}
          </div>
          <label className="relative ml-auto w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your listings" className="h-9 w-full rounded-xl border-2 border-slate-100 pl-8 pr-3 text-xs outline-none focus:border-primary" />
          </label>
        </div>

        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center">
            <Home className="size-6 text-slate-300" />
            <p className="text-xs font-medium text-slate-700">{all.length ? "No listings here" : "You haven't listed a property yet"}</p>
            <p className="text-[11px] text-muted-foreground">{all.length ? "Try another tab or search." : "Add your first property. It is reviewed within 24 hours."}</p>
            {!all.length && <Button asChild className="mt-1 h-9 text-xs"><Link href={Routes.dashboard["professional tools"]["add new properties"]}>Add a property</Link></Button>}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {shown.map((p) => {
              const [sl, sc] = LISTING_STATUS[p.status] ?? [p.status, "bg-slate-100 text-slate-600"];
              const cover = [...(p.property_media ?? [])].sort((a, b) => a.position - b.position).find((m) => m.media_type !== "video")?.url;
              const primary = p.status === "approved" ? ["Pause", Pause] : p.status === "paused" ? ["Resume", Play] : p.status === "unlisted" ? ["Publish", Send] : null;
              const fix = p.status === "rejected" || p.status === "unlisted";
              return (
                <li key={p.id} className="flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center">
                  <Link href={editHref(p.id)} className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:w-32">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {cover ? <CdnImg w={120} src={cover} alt="" className="size-full object-cover" /> : <span className="flex size-full items-center justify-center"><Home className="size-5 text-slate-300" /></span>}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", sc)}>{sl}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", KIND_INFO[listingKind(p)].badge)}>{kindLabel(p)}</span>
                      <span className="text-[10px] text-muted-foreground">{typeLabel(p.property_type)}</span>
                    </div>
                    <p className="truncate text-sm font-semibold text-slate-800">{p.title || "Untitled draft"}</p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground"><MapPin className="size-3 shrink-0" />{[p.area, p.city].filter(Boolean).join(", ") || "No address yet"}</p>
                    <p className="text-xs font-bold text-primary">{p.price_kobo ? naira(p.price_kobo) : "—"} <span className="text-[10px] font-normal text-muted-foreground">{perSuffix(p.price_period)}</span></p>
                    <p className="flex flex-wrap gap-x-3 text-[10px] text-muted-foreground">
                      <span><Eye className="mr-0.5 inline size-3" />{p.viewsThisWeek} views this week</span>
                      <span><CalendarCheck className="mr-0.5 inline size-3" />{p.bookingsCount} inspection{p.bookingsCount === 1 ? "" : "s"}</span>
                      <span>Updated {dayjs(p.updated_at ?? p.created_at).format("D MMM YYYY")}</span>
                    </p>
                    {p.status === "rejected" && p.rejection_reason && <p className="line-clamp-2 text-[11px] text-red-700">Reason: {p.rejection_reason}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {(p.status === "pending" || p.status === "rejected") && <Button variant="ghost" className="h-9 text-[11px]" onClick={() => openReport(p)}><ClipboardCheck className="mr-1 size-3.5" />Review report</Button>}
                    {fix ? <Button variant="outline" className="h-9 text-[11px]" asChild><Link href={editHref(p.id)}><PenLine className="mr-1 size-3.5" />{p.status === "rejected" ? "Edit & resubmit" : "Continue"}</Link></Button>
                      : <Button variant="outline" className="h-9 text-[11px]" asChild><Link href={editHref(p.id)}><PenLine className="mr-1 size-3.5" />Edit</Link></Button>}
                    {p.status === "approved" && <PromoteButton target="listing" targetId={p.id} title={p.title} area={(p as any).area} className="h-9" />}
                    {primary && (() => { const [l, I] = primary as [string, any]; return <Button variant={p.status === "approved" ? "outline" : "default"} className="h-9 text-[11px]" disabled={busy === p.id} onClick={() => act(p)}>{busy === p.id ? <Loader2 className="size-3.5 animate-spin" /> : <><I className="mr-1 size-3.5" />{l}</>}</Button>; })()}
                    <Popover>
                      <PopoverTrigger asChild><button type="button" aria-label="More actions" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><MoreVertical className="size-4" /></button></PopoverTrigger>
                      <PopoverContent align="end" className="flex w-48 flex-col p-1">
                        {(p.status === "approved" || p.status === "rented") && <Link href={propertyPath({ id: p.id, title: p.title, area: p.area })} target="_blank" className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-slate-100"><ExternalLink className="size-3.5" />View live listing</Link>}
                        <Link href={editHref(p.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-slate-100"><PenLine className="size-3.5" />Edit</Link>
                        <button type="button" onClick={() => remove(p)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-slate-100 text-red-600 hover:bg-red-50"><Trash2 className="size-3.5" />Delete</button>
                      </PopoverContent>
                    </Popover>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {report && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setReport(null)}>
          <div role="dialog" aria-modal className="flex max-h-[85vh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div><p className="text-[10px] text-muted-foreground">Review report</p><h3 className="text-sm font-semibold text-slate-800">{report.listing.title}</h3></div>
              <button type="button" aria-label="Close" onClick={() => setReport(null)} className="rounded-lg p-1 hover:bg-slate-100"><X className="size-4" /></button>
            </div>
            {!report.data ? <div className="flex justify-center p-6"><Loader2 className="size-5 animate-spin text-primary" /></div> : (
              <>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-800">{report.data.title}</p><p className="text-[11px] text-muted-foreground">{report.data.summary}</p></div>
                {report.data.rejectionReason && <p className="rounded-xl bg-red-50 p-3 text-[11px] text-red-700">{report.data.rejectionReason}</p>}
                {report.data.fixes.length > 0 && <div><p className="mb-1 text-[11px] font-semibold text-slate-700">To fix</p><ul className="flex flex-col gap-1">{report.data.fixes.map((x) => <li key={x.text} className="text-[11px] text-slate-700">{x.required ? "• (required) " : "• "}{x.text}</li>)}</ul></div>}
                {report.data.passed.length > 0 && <div><p className="mb-1 text-[11px] font-semibold text-slate-700">Passed</p><ul className="flex flex-col gap-1">{report.data.passed.map((x) => <li key={x} className="text-[11px] text-emerald-700">✓ {x}</li>)}</ul></div>}
                <Button asChild className="h-10 text-xs"><Link href={editHref(report.listing.id)}>Edit listing</Link></Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
