"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { Flag, Home, MessageSquareReply, Star, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { reviewAction, type DashboardReview, type ReviewSummary } from "@/actions/reviews";
import CdnImg from "@/components/CdnImg";

const FILTERS = ["All", "Responded", "Awaiting response", "Flagged"] as const;
type Filter = (typeof FILTERS)[number];

function Stars({ value, size = "size-3.5" }: { value: number; size?: string }) {
  return (
    <span className="flex" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn(size, n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-300")} />)}
    </span>
  );
}

/** Dashboard → Reviews: received reviews with summary, filters and replies (agents), or the reviews you wrote (tenants). */
export default function Reviews({ reviews, summary, canReply }: { reviews: DashboardReview[]; summary: ReviewSummary | null; canReply: boolean }) {
  const [items, setItems] = useState(reviews);
  const [filter, setFilter] = useState<Filter>("All");
  const shown = useMemo(() => items.filter((r) => filter === "All" || (filter === "Responded" ? !!r.reply : filter === "Awaiting response" ? !r.reply : r.flagged)), [items, filter]);
  const count = (f: Filter) => items.filter((r) => f === "All" || (f === "Responded" ? !!r.reply : f === "Awaiting response" ? !r.reply : r.flagged)).length;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">{canReply ? "Reviews" : "My reviews"}</h1>
        <p className="text-xs text-muted-foreground">{canReply ? "What tenants say after their inspections. Replies are public." : "Reviews you have written after your inspections."}</p>
      </div>

      {canReply && summary && summary.count > 0 && (
        <section className="grid gap-4 rounded-2xl border bg-white p-5 sm:grid-cols-[160px_minmax(0,1fr)]">
          <div className="flex flex-col items-start gap-1">
            <p className="text-3xl font-semibold text-slate-900">{summary.average.toFixed(1)}</p>
            <Stars value={summary.average} size="size-4" />
            <p className="text-[11px] text-muted-foreground">Based on {summary.count} review{summary.count === 1 ? "" : "s"}</p>
          </div>
          <ul className="flex flex-col justify-center gap-1.5">
            {[5, 4, 3, 2, 1].map((st) => {
              const pct = summary.distribution.find((d) => d.stars === st)?.percent ?? 0;
              return (
                <li key={st} className="flex items-center gap-2 text-[11px] text-slate-600">
                  <span className="w-3 text-right">{st}</span><Star className="size-3 fill-amber-400 text-amber-400" />
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} /></span>
                  <span className="w-8 text-right text-muted-foreground">{pct}%</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {canReply && items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={cn("rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors", filter === f ? "border-primary bg-primary text-white" : "bg-white text-slate-600 hover:border-primary")}>
              {f} <span className="opacity-70">({count(f)})</span>
            </button>
          ))}
        </div>
      )}

      <section className="flex flex-col gap-3">
        {shown.length ? shown.map((r) => <ReviewCard key={r.id} r={r} canReply={canReply} onChange={(next) => setItems((x) => x.map((y) => (y.id === r.id ? { ...y, ...next } : y)))} />) : (
          <div className="flex flex-col items-center gap-1 rounded-2xl border bg-white p-10 text-center">
            <Star className="size-6 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700">{items.length ? "No reviews here" : "No reviews yet"}</p>
            <p className="text-[11px] text-muted-foreground">{items.length ? "Try another filter." : canReply ? "Tenants can review you after a completed inspection." : "After an inspection you can review the property from its page."}</p>
          </div>
        )}
      </section>
    </div>
  );
}

function ReviewCard({ r, canReply, onChange }: { r: DashboardReview; canReply: boolean; onChange: (x: Partial<DashboardReview>) => void }) {
  const { setAlert } = useAlert();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(r.reply ?? "");
  const [pending, start] = useTransition();

  const reply = () => start(async () => {
    if (!draft.trim()) return;
    const res = await reviewAction(r.id, "reply", draft);
    setAlert(res.message, res.success ? "success" : "error");
    if (res.success) { onChange({ reply: draft.trim(), repliedAt: new Date().toISOString() }); setEditing(false); }
  });
  const flag = () => start(async () => {
    const res = await reviewAction(r.id, "flag");
    setAlert(res.message, res.success ? "success" : "error");
    if (res.success) onChange({ flagged: true });
  });

  return (
    <article className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {r.avatar ? <CdnImg w={36} src={r.avatar} alt="" className="size-9 rounded-full object-cover" /> : <span className="flex size-9 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold uppercase text-slate-600">{r.name.slice(0, 2)}</span>}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-800">{r.name}</p>
            <p className="text-[10px] text-muted-foreground">{dayjs(r.date).format("D MMM YYYY")}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Stars value={r.rating} />
          {r.flagged && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700">Flagged</span>}
        </div>
      </div>

      {r.comment && <p className="text-xs leading-relaxed text-slate-700">{r.comment}</p>}

      {r.propertyTitle && (
        r.propertyHref ? (
          <Link href={r.propertyHref} className="flex items-center gap-2 self-start rounded-lg bg-slate-50 p-1.5 pr-3 hover:bg-slate-100">
            {r.photo ? <CdnImg w={32} src={r.photo} alt="" className="size-8 rounded-md object-cover" /> : <span className="flex size-8 items-center justify-center rounded-md bg-white"><Home className="size-3.5 text-slate-400" /></span>}
            <span className="text-[11px] text-slate-600">{[r.propertyTitle, r.propertyArea].filter(Boolean).join(", ")}</span>
          </Link>
        ) : <span className="text-[11px] text-slate-600">{r.propertyTitle}</span>
      )}

      {r.reply && !editing && (
        <div className="rounded-xl border-l-2 border-primary bg-primary/5 p-3">
          <p className="text-[10px] font-semibold text-primary">{canReply ? "Your reply" : "Agent's reply"}{r.repliedAt ? ` · ${dayjs(r.repliedAt).format("D MMM YYYY")}` : ""}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-700">{r.reply}</p>
        </div>
      )}

      {editing && (
        <div className="flex flex-col gap-2">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} maxLength={1000} autoFocus placeholder="Thank the reviewer or respond to their feedback. Replies are public."
            className="w-full resize-y rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs outline-none focus:border-primary" />
          <div className="flex gap-2 self-end">
            <Button variant="ghost" className="h-8 text-[11px]" onClick={() => { setEditing(false); setDraft(r.reply ?? ""); }}>Cancel</Button>
            <Button className="h-8 text-[11px]" loading={pending} disabled={!draft.trim()} onClick={reply}>{r.reply ? "Update reply" : "Post reply"}</Button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-4 border-t pt-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1"><ThumbsUp className="size-3.5" /> {r.helpful} found this helpful</span>
        {canReply && !editing && <button type="button" onClick={() => setEditing(true)} className="flex items-center gap-1 font-medium text-primary hover:underline"><MessageSquareReply className="size-3.5" />{r.reply ? "Edit reply" : "Reply"}</button>}
        {canReply && !r.flagged && <button type="button" onClick={flag} disabled={pending} className="ml-auto flex items-center gap-1 hover:text-red-600"><Flag className="size-3.5" /> Report</button>}
      </div>
    </article>
  );
}
