import Link from "next/link";
import dayjs from "dayjs";
import { ArrowLeft, Download, MapPin } from "lucide-react";
import type { TransactionDetail } from "@/actions/transactions";
import StatusBadge from "./StatusBadge";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const OTP: Record<string, string> = { completed: "Verified", confirmed: "Awaiting inspection", paid: "Awaiting confirmation", cancelled: "Cancelled", declined: "Declined", expired: "Expired" };

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-[11px] text-muted-foreground">{label}</dt>
      <dd className={`break-all text-right text-xs ${mono ? "font-mono text-[11px] text-slate-600" : "font-medium text-slate-800"}`}>{value}</dd>
    </div>
  );
}

/** One payment: amount, status, details and receipt. */
export default function TransactionDetails({ t, role }: { t: TransactionDetail; role: "business" | "personal" }) {
  const when = dayjs(t.date);
  const method = `Paystack${t.channel ? ` · ${t.channel}` : ""}`;
  const rows: { label: string; value: React.ReactNode; mono?: boolean }[] = [
    { label: role === "business" && t.planName ? "Plan" : "Type", value: t.planName ?? t.title.split(" - ")[0] },
    ...(t.description ? [{ label: "Description", value: t.description }] : []),
    ...(role === "personal" && t.counterparty ? [{ label: t.counterpartyRole ?? "Agent", value: t.counterparty }] : []),
    ...(t.validFrom && t.validTo ? [{ label: "Valid", value: `${dayjs(t.validFrom).format("D MMM YYYY")} – ${dayjs(t.validTo).format("D MMM YYYY")}` }] : []),
    { label: "Reference", value: t.reference, mono: true },
    { label: "Date", value: when.format("D MMMM YYYY, h:mm A") },
    { label: "Payment method", value: method },
    ...(t.purpose === "inspection" ? [{ label: "Inspection code", value: OTP[t.bookingStatus ?? ""] ?? "Pending" }] : []),
    ...(role === "business" ? [{ label: "Paid by", value: t.payerEmail }] : []),
  ];

  return (
    <div className="flex w-full flex-col gap-4">
      <Link href="/dashboard/engagement/transactions" className="flex w-fit items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-slate-800">
        <ArrowLeft className="size-3.5" /> Back to transactions
      </Link>

      <section className="overflow-hidden rounded-2xl border bg-white">
        <div className="flex items-start justify-between gap-3 border-b bg-gradient-to-r from-primary/5 to-primary/10 p-5">
          <div>
            <p className="text-[11px] text-muted-foreground">{t.title.split(" - ")[0]}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{naira(t.amount)}</p>
          </div>
          <StatusBadge status={t.status} size="md" />
        </div>

        {role === "personal" && t.property && (
          <Link href={`/property/${t.property.id}`} className="flex items-center gap-3 border-b p-5 hover:bg-slate-50">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><MapPin className="size-4" /></span>
            <span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-800">{t.property.title}</span><span className="block truncate text-[11px] text-muted-foreground">{t.property.address}</span></span>
          </Link>
        )}

        <dl className="divide-y px-5">{rows.map((r) => <Row key={r.label} {...r} />)}</dl>

        <div className="border-t p-5">
          {t.status === "success" ? (
            <a href={`/api/receipts/${t.id}`} className="inline-flex h-10 items-center gap-2 rounded-md border border-primary px-4 text-xs font-medium text-primary hover:bg-primary/5">
              <Download className="size-3.5" /> Download receipt (PDF)
            </a>
          ) : (
            <p className="text-[11px] text-muted-foreground">{t.status === "refunded" ? "This payment was refunded." : "A receipt is available once the payment is successful."}</p>
          )}
        </div>
      </section>
    </div>
  );
}
