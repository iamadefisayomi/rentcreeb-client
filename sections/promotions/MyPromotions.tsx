"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { Eye, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { payPromotion, removePromotion, type MyPromotion } from "@/actions/promotions";
import PromoteButton from "./PromoteDialog";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const STATUS: Record<string, [string, string]> = {
  active: ["Live", "bg-emerald-50 text-emerald-700"], queued: ["Starts soon", "bg-sky-50 text-sky-700"], pending: ["Awaiting payment", "bg-amber-50 text-amber-700"],
  expired: ["Ended", "bg-slate-100 text-slate-600"], cancelled: ["Stopped", "bg-red-50 text-red-700"],
};
const state = (p: MyPromotion, now: number) =>
  p.status === "active" && p.starts_at && Date.parse(p.starts_at) > now ? "queued" : p.status === "active" && p.ends_at && Date.parse(p.ends_at) < now ? "expired" : p.status;
const href = (p: MyPromotion) => (p.target === "listing" ? (p.listedIn === "short-let" ? `/stays/${p.target_id}` : `/property/${p.target_id}`) : null);
type Tab = "all" | "live" | "pending" | "ended";

/** My promotions (website): filters, results, and actions (view, extend / promote again, pay or remove unpaid). */
export default function MyPromotions({ promotions }: { promotions: MyPromotion[] }) {
  const { setAlert } = useAlert();
  const [tab, setTab] = useState<Tab>("all");
  const [pending, start] = useTransition();
  const [now] = useState(() => Date.now());
  const lists = useMemo(() => ({
    all: promotions, live: promotions.filter((p) => ["active", "queued"].includes(state(p, now))),
    pending: promotions.filter((p) => state(p, now) === "pending"), ended: promotions.filter((p) => state(p, now) === "expired"),
  }), [promotions, now]);

  const pay = (id: string) => start(async () => { const r = await payPromotion(id); if (r.success) window.location.href = r.data.payUrl; else setAlert(r.message, "error"); });
  const remove = (id: string) => { if (!confirm("Remove this unpaid promotion? Nothing has been charged.")) return; start(async () => { const r = await removePromotion(id); setAlert(r.message ?? "Removed", r.success ? "success" : "error"); }); };

  if (!promotions.length) return <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-xs text-muted-foreground">No promotions yet. Use Promote on a live listing in My Properties or Hosting.</p>;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {([["all", "All"], ["live", "Live"], ["pending", "Awaiting payment"], ["ended", "Ended"]] as [Tab, string][]).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("rounded-full border px-3 py-1 text-[11px]", tab === k ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}>{l} ({lists[k].length})</button>
        ))}
      </div>
      {!lists[tab].length && <p className="py-6 text-center text-xs text-muted-foreground">Nothing here.</p>}
      <ul className="flex flex-col gap-2">
        {lists[tab].map((p) => {
          const st = state(p, now);
          const [label, cls] = STATUS[st] ?? [st, "bg-slate-100 text-slate-600"];
          const left = p.ends_at ? Math.max(0, Math.ceil((Date.parse(p.ends_at) - now) / 864e5)) : 0;
          const lift = p.views != null && p.viewsBefore ? Math.round(((p.views - p.viewsBefore) / p.viewsBefore) * 100) : null;
          const link = href(p);
          return (
            <li key={p.id} className="flex flex-col gap-2 rounded-xl border bg-white p-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-800">{p.promotion_products?.name ?? "Promotion"}</p>
                  <p className="text-slate-700">{p.targetTitle ?? "Removed listing"}{p.area ? ` · ${p.area}` : ""}</p>
                  <p className="text-muted-foreground">
                    {st === "pending" ? "Starts when payment is confirmed" : st === "queued" ? `Starts ${dayjs(p.starts_at).format("D MMM")}, after your current one · ends ${dayjs(p.ends_at).format("D MMM")}` : `${dayjs(p.starts_at).format("D MMM")} → ${dayjs(p.ends_at).format("D MMM YYYY")}`}
                    {st === "active" ? ` · ${left} day${left === 1 ? "" : "s"} left` : ""} · {p.paid_with === "card" || p.paid_with === "admin" ? (p.price_kobo ? naira(p.price_kobo) : "free") : "boost"}
                  </p>
                  {p.views != null && <p className="font-medium text-primary">{p.views} view{p.views === 1 ? "" : "s"} {st === "active" ? "so far" : "while promoted"}{lift != null ? ` · ${lift >= 0 ? "+" : ""}${lift}% vs before` : ""}</p>}
                  {p.targetLive === false && <p className="text-red-600">This listing is no longer live, so it isn&apos;t shown.</p>}
                </div>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", cls)}>{label}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {st === "pending" ? <>
                  <Button className="h-8 text-[11px]" disabled={pending} onClick={() => pay(p.id)}><Zap className="mr-1 size-3.5" />Pay now</Button>
                  <Button variant="outline" className="h-8 text-[11px]" disabled={pending} onClick={() => remove(p.id)}>Remove</Button>
                </> : <>
                  {link && <Link href={link} target="_blank" className="flex h-8 items-center gap-1 rounded-md border px-3 text-[11px] text-slate-700 hover:bg-slate-50"><Eye className="size-3.5" />View</Link>}
                  {p.targetLive !== false && <PromoteButton target={p.target} targetId={p.target_id} title={p.target === "artisan" ? "Your artisan profile" : p.targetTitle ?? "Listing"} area={p.area ?? p.targetArea} />}
                </>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-center text-[11px] text-muted-foreground">Promotions are always labelled “Sponsored”. Promoting the same item again adds time after the current one ends.</p>
    </div>
  );
}
