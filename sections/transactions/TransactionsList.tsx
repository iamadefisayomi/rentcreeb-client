"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import dayjs from "dayjs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Transaction } from "@/actions/transactions";
import StatusBadge from "./StatusBadge";

/** Figma: "Agent / Transactions" and "Renter / Transactions". */
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const TIME: Record<string, number | null> = { all: null, "7": 7, "30": 30, "90": 90, "365": 365 };
const TIME_LABEL: Record<string, string> = { all: "All Time", "7": "Last 7 days", "30": "Last 30 days", "90": "Last 3 months", "365": "Last 12 months" };
const TYPE_LABEL: Record<string, string> = {
  all: "All Transactions", subscription: "Subscriptions", inspection: "Inspection Bookings", rent: "Rent", rentsave: "RentKeepa",
  job_escrow: "Repair Jobs", job_topup: "Repair Jobs", bill: "Bills",
};

const triggerClass =
  "h-[44px] w-full rounded-[8px] border border-[#aaafe4] bg-[#f8f9ff] px-[13px] text-[14px] text-[#0a0a0a] shadow-none focus:ring-0 [&>svg]:opacity-100 [&>svg]:text-[#585b8b]";

export default function TransactionsList({ transactions, role }: { transactions: Transaction[]; role: "agent" | "renter" }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [time, setTime] = useState("all");

  const types = useMemo(() => ["all", ...new Set(transactions.map((t) => (t.purpose === "job_topup" ? "job_escrow" : t.purpose)))], [transactions]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/[₦,\s]/g, "");
    const days = TIME[time];
    return transactions.filter((t) => {
      if (type !== "all" && (t.purpose === "job_topup" ? "job_escrow" : t.purpose) !== type) return false;
      if (days && dayjs(t.date).isBefore(dayjs().subtract(days, "day"))) return false;
      if (q && !t.reference.toLowerCase().includes(q) && !String(t.amount).includes(q) && !t.title.toLowerCase().replace(/\s/g, "").includes(q)) return false;
      return true;
    });
  }, [transactions, query, type, time]);

  return (
    <div className="flex w-full flex-col gap-8 rounded-[12px] bg-[#f8f9ff] p-4 md:p-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[26px] font-semibold leading-[48px] tracking-[-0.64px] text-[#1c1d38] md:text-[32px]">
          {role === "renter" ? "My Transactions" : "Transactions"}
        </h1>
        <p className="text-[14px] leading-[21px] tracking-[-0.28px] text-[#585b8b]">
          {role === "renter" ? "Track your inspection bookings, OTP payments, and other payments." : "View your subscription payments and activity history."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#dbdffb] bg-white p-4 md:grid-cols-3 md:gap-3 md:p-[17px]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-[12px] top-[14px] size-4 text-[#aaafe4]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by reference or amount"
            className="h-[44px] w-full rounded-[8px] border border-[#aaafe4] bg-[#f8f9ff] pl-[40px] pr-[12px] text-[14px] text-[#0a0a0a] outline-none placeholder:text-[#aaafe4] focus:border-[#2e62ff]"
          />
        </label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className={triggerClass}><SelectValue /></SelectTrigger>
          <SelectContent>
            {types.map((t) => <SelectItem key={t} value={t} className="text-[14px]">{TYPE_LABEL[t] ?? t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={time} onValueChange={setTime}>
          <SelectTrigger className={triggerClass}><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.keys(TIME).map((t) => <SelectItem key={t} value={t} className="text-[14px]">{TIME_LABEL[t]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-4">
        {shown.length ? (
          shown.map((t) => (
            <Link
              key={t.id}
              href={`/dashboard/engagement/transactions/${t.id}`}
              className="group flex flex-col gap-3 rounded-[12px] border border-[#dbdffb] bg-white p-[21px] transition-colors hover:border-[#2e62ff] focus-visible:border-[#2e62ff] focus-visible:outline-none"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="truncate text-[16px] font-semibold leading-[24px] tracking-[-0.32px] text-[#1c1d38]">
                    {role === "renter" ? (t.purpose === "inspection" ? "Inspection Booking" : t.title.split(" - ")[0]) : t.title}
                  </h3>
                  {role === "renter" && t.subtitle ? <p className="truncate text-[12px] leading-[18px] tracking-[-0.24px] text-[#585b8b]">{t.subtitle}</p> : null}
                  {role === "renter" && t.counterparty ? <p className="text-[12px] leading-[18px] tracking-[-0.24px] text-[#585b8b]">Agent: {t.counterparty}</p> : null}
                </div>
                <StatusBadge status={t.status} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] leading-[18px] tracking-[-0.24px] text-[#585b8b]">Amount</span>
                  <span className="text-[16px] font-semibold leading-[24px] tracking-[-0.32px] text-[#1c1d38]">{naira(t.amount)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] leading-[18px] tracking-[-0.24px] text-[#585b8b]">Date &amp; Time</span>
                  <span className="text-[12px] font-medium leading-[18px] tracking-[-0.24px] text-[#1c1d38]">{dayjs(t.date).format("MMM D, YYYY • h:mm A")}</span>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[rgba(170,175,228,0.3)] pt-[5px]">
                <div className="flex min-w-0 items-center gap-4 text-[11px] leading-[16.5px] tracking-[-0.22px] text-[#585b8b]">
                  {t.channel ? <span>{t.channel}</span> : null}
                  <span className="truncate font-[Inter,sans-serif]">{t.reference}</span>
                </div>
                <ChevronRight className="size-4 shrink-0 text-[#2e62ff]" />
              </div>
            </Link>
          ))
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-[12px] border border-[#dbdffb] bg-white p-10 text-center">
            <p className="text-[16px] font-semibold text-[#1c1d38]">{transactions.length ? "No transactions match your filters" : "No transactions yet"}</p>
            <p className="text-[14px] text-[#585b8b]">
              {transactions.length ? "Try another search, type or date range." : role === "renter" ? "Inspection bookings and other payments will appear here." : "Plan payments and other payments will appear here."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
