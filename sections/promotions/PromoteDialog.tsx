"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { buyPromotion, getMyPromotions, getPromoProducts, type PromoProduct, type PromoTarget } from "@/actions/promotions";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;

/** "Promote" button + dialog for a live listing (or project / artisan profile). Same products and rules as the app. */
export default function PromoteButton({ target, targetId, title, area, className }: { target: PromoTarget; targetId: string; title: string; area?: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" className={cn("h-8 text-[11px]", className)} onClick={() => setOpen(true)}><Megaphone className="mr-1 size-3.5" />Promote</Button>
      {open && <PromoteDialog target={target} targetId={targetId} title={title} area={area} onClose={() => setOpen(false)} />}
    </>
  );
}

function PromoteDialog({ target, targetId, title, area: defaultArea, onClose }: { target: PromoTarget; targetId: string; title: string; area?: string | null; onClose: () => void }) {
  const { setAlert } = useAlert();
  const [products, setProducts] = useState<PromoProduct[] | null>(null);
  const [credits, setCredits] = useState(0);
  const [area, setArea] = useState(defaultArea ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    getPromoProducts(target).then((r) => setProducts(r.success ? r.data : []));
    if (target === "listing") getMyPromotions().then((r) => r.success && setCredits(r.data.credits + r.data.planCreditsLeft));
  }, [target]);

  const buy = async (p: PromoProduct, useCredit = false) => {
    if (p.kind === "area_top" && !area.trim()) return setAlert("Enter the area to top", "error");
    setBusy(p.id + (useCredit ? ":c" : ""));
    const r = await buyPromotion({ productId: p.id, targetId: p.kind === "credits" ? undefined : targetId, area: p.kind === "area_top" ? area.trim() : undefined, useCredit });
    setBusy(null);
    if (!r.success) return setAlert(r.message, "error");
    if (r.data.payUrl) { window.location.href = r.data.payUrl; return; }
    setAlert(`${p.name} is live`, "success"); onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-sm">Promote · {title}</DialogTitle>
          <DialogDescription className="text-xs">Promoted items show first in search or on the homepage, always labelled “Sponsored”. Buying again adds time on top. Prices include VAT.</DialogDescription>
        </DialogHeader>
        {target === "listing" && <p className="rounded-lg bg-primary/5 p-2 text-xs text-slate-700"><b>{credits}</b> boost{credits === 1 ? "" : "s"} available (bought and included in your plan this month).</p>}
        {!products && <p className="text-xs text-muted-foreground">Loading…</p>}
        <ul className="flex flex-col gap-2">
          {(products ?? []).map((p) => (
            <li key={p.id} className={cn("flex flex-col gap-2 rounded-xl border p-3", p.kind === "premium" && "border-orange-300")}>
              <div className="flex items-start justify-between gap-2">
                <div><p className="text-xs font-semibold text-slate-800">{p.name}</p>{p.description && <p className="text-[11px] text-muted-foreground">{p.description}</p>}</div>
                <p className="shrink-0 text-sm font-bold text-slate-800">{p.contact_sales ? "Custom" : naira(p.price_kobo)}</p>
              </div>
              <p className="text-[10px] text-muted-foreground">{p.kind === "credits" ? `${p.credits} boosts to use any time` : p.contact_sales ? "Arranged with our team" : `${p.duration_days} days`}</p>
              {p.kind === "area_top" && <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area to top, e.g. Lekki Phase 1" className="h-9 rounded-lg border px-2 text-xs outline-none focus:border-primary" />}
              <div className="flex gap-2">
                {p.kind === "boost" && credits > 0 && <Button variant="secondary" className="h-8 flex-1 text-[11px]" loading={busy === p.id + ":c"} onClick={() => buy(p, true)}>Use a boost</Button>}
                {p.contact_sales ? <Button asChild variant="outline" className="h-8 flex-1 text-[11px]"><Link href={`/contact-us?topic=${encodeURIComponent(p.name)}`}>Talk to us</Link></Button>
                  : <Button variant={p.kind === "premium" ? "default" : "outline"} className="h-8 flex-1 text-[11px]" loading={busy === p.id} onClick={() => buy(p)}>{p.kind === "credits" ? "Buy" : "Pay"} {naira(p.price_kobo)}</Button>}
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
