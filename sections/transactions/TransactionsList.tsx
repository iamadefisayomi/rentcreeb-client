"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Receipt, Search } from "lucide-react";
import dayjs from "dayjs";
import type { Transaction } from "@/actions/transactions";
import { cn } from "@/lib/utils";
import StatusBadge from "./StatusBadge";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const TIME: [string, string, number | null][] = [["all", "All time", null], ["7", "Last 7 days", 7], ["30", "Last 30 days", 30], ["90", "Last 3 months", 90], ["365", "Last 12 months", 365]];
const TYPE_LABEL: Record<string, string> = {
  all: "All types", subscription: "Subscriptions", inspection: "Inspection bookings", rent: "Rent", rentsave: "RentKeepa",
  job_escrow: "Repair jobs", bill: "Bills", utility: "Airtime & utilities", wallet_topup: "Wallet top-ups", nin_verification: "NIN verification",
};
const STATUS: [string, string][] = [["all", "Any status"], ["success", "Successful"], ["pending", "Pending"], ["failed", "Failed"], ["refunded", "Refunded"]];
const select = "h-10 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 text-xs text-slate-800 outline-none focus:border-primary";
const kind = (p: string) => (p === "job_topup" ? "job_escrow" : p);

/** Dashboard → Transactions: every payment, with search and filters. */
export default function TransactionsList({ transactions, role }: { transactions: Transaction[]; role: "business" | "personal" }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [time, setTime] = useState("all");
  const [status, setStatus] = useState("all");

  const types = useMemo(() => ["all", ...new Set(transactions.map((t) => kind(t.purpose)))], [transactions]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/[₦,\s]/g, "");
    const days = TIME.find(([k]) => k === time)?.[2] ?? null;
    return transactions.filter((t) => {
      if (type !== "all" && kind(t.purpose) !== type) return false;
      if (status !== "all" && t.status !== status) return false;
      if (days && dayjs(t.date).isBefore(dayjs().subtract(days, "day"))) return false;
      if (q && !t.reference.toLowerCase().includes(q) && !String(t.amount).includes(q) && !t.title.toLowerCase().replace(/\s/g, "").includes(q)) return false;
      return true;
    });
  }, [transactions, query, type, time, status]);

  const paid = shown.filter((t) => t.status === "success").reduce((s, t) => s + t.amount, 0);
  const pending = shown.filter((t) => t.status === "pending").length;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">Transactions</h1>
        <p className="text-xs text-muted-foreground">
          {role === "personal" ? "Inspection bookings, rent, RentKeepa deposits and other payments." : "Plan payments and other payments on your account."}
        </p>
      </div>

      <section className="grid grid-cols-3 gap-3">
        {[["Payments", String(shown.length)], ["Paid", naira(paid)], ["Pending", String(pending)]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border bg-white p-4"><p className="text-[11px] text-muted-foreground">{k}</p><p className="mt-1 truncate text-sm font-semibold text-slate-800">{v}</p></div>
        ))}
      </section>

      <section className="grid gap-2 rounded-2xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reference, title or amount" aria-label="Search transactions"
            className={cn(select, "pl-9 placeholder:text-slate-400")} />
        </label>
        <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)} className={select}>{types.map((t) => <option key={t} value={t}>{TYPE_LABEL[t] ?? t}</option>)}</select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={select}>{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select aria-label="Date range" value={time} onChange={(e) => setTime(e.target.value)} className={select}>{TIME.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-white">
        {shown.length ? (
          <ul className="divide-y">
            {shown.map((t) => (
              <li key={t.id}>
                <Link href={`/dashboard/engagement/transactions/${t.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
                  <span className="hidden size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex"><Receipt className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800">{t.purpose === "inspection" ? "Inspection booking" : t.title.split(" - ")[0]}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {[t.subtitle, role === "personal" && t.counterparty ? `Agent: ${t.counterparty}` : null, dayjs(t.date).format("D MMM YYYY, h:mm A")].filter(Boolean).join(" · ")}
                    </span>
                    <span className="block truncate font-mono text-[10px] text-slate-400">{t.reference}{t.channel ? ` · ${t.channel}` : ""}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-xs font-semibold text-slate-800">{naira(t.amount)}</span>
                    <StatusBadge status={t.status} />
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-1 p-10 text-center">
            <p className="text-xs font-semibold text-slate-800">{transactions.length ? "No transactions match your filters" : "No transactions yet"}</p>
            <p className="text-[11px] text-muted-foreground">
              {transactions.length ? "Try another search, type, status or date range." : role === "personal" ? "Inspection bookings and other payments will appear here." : "Plan payments and other payments will appear here."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
