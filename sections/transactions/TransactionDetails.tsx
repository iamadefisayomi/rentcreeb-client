import Link from "next/link";
import dayjs from "dayjs";
import { ArrowLeft, Download, MapPin } from "lucide-react";
import type { TransactionDetail } from "@/actions/transactions";
import StatusBadge from "./StatusBadge";

/** Figma: "Agent / Transaction Details" and "Renter / Transaction Details". */
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const OTP: Record<string, string> = { completed: "Verified", confirmed: "Awaiting inspection", paid: "Awaiting confirmation", cancelled: "Cancelled", declined: "Declined", expired: "Expired" };

function Row({ label, value, mono, last }: { label: string; value: React.ReactNode; mono?: boolean; last?: boolean }) {
  return (
    <div className={`flex min-h-[46px] items-center justify-between gap-4 py-2 ${last ? "" : "border-b border-[rgba(170,175,228,0.2)]"}`}>
      <span className="shrink-0 text-[14px] leading-[21px] tracking-[-0.28px] text-[#585b8b]">{label}</span>
      <span className={`text-right text-[14px] leading-[21px] tracking-[-0.28px] break-all ${mono ? "font-[Inter,sans-serif] text-[#585b8b]" : "font-medium text-[#1c1d38]"}`}>{value}</span>
    </div>
  );
}

export default function TransactionDetails({ t, role }: { t: TransactionDetail; role: "agent" | "renter" }) {
  const when = dayjs(t.date);
  const rows: { label: string; value: React.ReactNode; mono?: boolean }[] =
    role === "renter"
      ? [
          { label: "Transaction Type", value: t.title.split(" - ")[0] },
          ...(t.description ? [{ label: "Description", value: t.description }] : []),
          ...(t.counterparty ? [{ label: `${t.counterpartyRole ?? "Agent"} Name`, value: t.counterparty }] : []),
          { label: "Transaction Reference", value: t.reference, mono: true },
          { label: "Date", value: when.format("MMMM D, YYYY") },
          { label: "Time", value: when.format("h:mm A") },
          { label: "Payment Method", value: `Paystack${t.channel ? ` - ${t.channel} Payment` : ""}` },
          ...(t.purpose === "inspection" ? [{ label: "OTP Status", value: OTP[t.bookingStatus ?? ""] ?? "Pending" }] : []),
        ]
      : [
          { label: "Plan / Item", value: t.planName ?? t.title },
          { label: "Description", value: t.description ?? t.title },
          { label: "Transaction Reference", value: t.reference, mono: true },
          { label: "Date", value: when.format("MMMM D, YYYY") },
          { label: "Time", value: when.format("h:mm A") },
          { label: "Payment Channel", value: `Paystack${t.channel ? ` - ${t.channel} Payment` : ""}` },
          { label: "Payer Email", value: t.payerEmail },
          { label: "User ID", value: `USR-${t.userId.slice(0, 8).toUpperCase()}` },
        ];

  return (
    <div className="flex w-full flex-col items-center gap-6 rounded-[12px] bg-[#f8f9ff] px-4 py-8">
      <div className="flex w-full max-w-[800px] flex-col gap-6">
        <Link href="/dashboard/engagement/transactions" className="flex w-fit items-center gap-2 text-[14px] font-medium leading-[21px] tracking-[-0.28px] text-[#585b8b] hover:text-[#1c1d38]">
          <ArrowLeft className="size-5" /> Back to Transactions
        </Link>

        <div className="w-full overflow-hidden rounded-[16px] border border-[#dbdffb] bg-white">
          <div className="flex flex-col gap-4 border-b border-[#dbdffb] bg-gradient-to-r from-[rgba(46,98,255,0.05)] to-[rgba(46,98,255,0.1)] p-6 md:p-8">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-[22px] font-semibold leading-[36px] tracking-[-0.48px] text-[#1c1d38] md:text-[24px]">Transaction Details</h1>
              <StatusBadge status={t.status} size="md" />
            </div>
            <p className="text-[30px] font-semibold leading-[54px] tracking-[-0.72px] text-[#2e62ff] md:text-[36px]">{naira(t.amount)}</p>
          </div>

          {role === "renter" && t.property ? (
            <div className="flex flex-col gap-4 border-b border-[#dbdffb] p-6 md:p-8">
              <h2 className="text-[16px] font-semibold leading-[24px] tracking-[-0.32px] text-[#1c1d38]">Property Information</h2>
              <Link href={`/property/${t.property.id}`} className="flex items-start gap-4">
                <div className="flex h-[90px] w-[120px] shrink-0 items-center justify-center rounded-[8px] bg-[linear-gradient(143deg,rgba(46,98,255,0.1)_0%,rgba(46,98,255,0.05)_100%),linear-gradient(90deg,#f3f4f6,#f3f4f6)]">
                  <MapPin className="size-8 text-[#2e62ff]" />
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-[14px] font-semibold leading-[21px] tracking-[-0.28px] text-[#1c1d38]">{t.property.title}</h3>
                  <p className="flex items-center gap-1 text-[12px] leading-[18px] tracking-[-0.24px] text-[#585b8b]"><MapPin className="size-3 shrink-0" />{t.property.address}</p>
                </div>
              </Link>
            </div>
          ) : null}

          <div className="flex flex-col gap-6 p-6 md:p-8">
            <div className="flex flex-col">
              {rows.map((r, i) => <Row key={r.label} {...r} last={i === rows.length - 1} />)}
            </div>
            <div className="border-t border-[rgba(170,175,228,0.3)] pt-[17px]">
              {t.status === "success" ? (
                <a
                  href={`/api/receipts/${t.id}`}
                  className="inline-flex h-[48px] items-center gap-4 rounded-[8px] border border-[#2e62ff] bg-white px-[13px] pr-5 text-[14px] font-medium leading-[21px] tracking-[-0.28px] text-[#2e62ff] hover:bg-[#2e62ff]/5"
                >
                  <Download className="size-4" /> Download Receipt
                </a>
              ) : (
                <p className="text-[13px] text-[#585b8b]">A receipt is available once the payment is successful.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
