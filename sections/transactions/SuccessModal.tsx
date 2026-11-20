import Link from "next/link";
import { CircleCheck, CircleX } from "lucide-react";
import StatusBadge from "./StatusBadge";

/** Figma: "Agent / Subscription Successful" and "Renter / Subscription Successful" (modal over a dimmed page). */
export type SummaryRow = { label: string; value: string; emphasis?: boolean; mono?: boolean; dividerBefore?: boolean };

export default function SuccessModal({
  ok = true,
  title,
  subtitle,
  summaryTitle,
  badge,
  rows,
  primary,
  secondary,
}: {
  ok?: boolean;
  title: string;
  subtitle: string;
  summaryTitle?: string;
  badge?: string;
  rows?: SummaryRow[];
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
}) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[rgba(0,0,0,0.5)] p-4">
      <div className="flex w-full max-w-[500px] flex-col items-center gap-6 rounded-[16px] bg-[#f8f9ff] p-6 shadow-[0px_10px_40px_0px_rgba(46,98,255,0.15)] md:p-8">
        <div className={`flex size-[96px] items-center justify-center rounded-full ${ok ? "bg-[rgba(46,98,255,0.1)]" : "bg-[#fef2f2]"}`}>
          {ok ? <CircleCheck className="size-16 text-[#2e62ff]" strokeWidth={2} /> : <CircleX className="size-16 text-[#c10007]" strokeWidth={2} />}
        </div>

        <div className="flex flex-col items-center gap-2 text-center">
          <h2 className="text-[24px] font-semibold leading-[42px] tracking-[-0.56px] text-[#1c1d38] md:text-[28px]">{title}</h2>
          <p className="max-w-[408px] text-[14px] leading-[21px] tracking-[-0.28px] text-[#585b8b]">{subtitle}</p>
        </div>

        {rows?.length ? (
          <div className="flex w-full flex-col gap-4 rounded-[12px] border border-[#dbdffb] bg-white p-[25px]">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold leading-[27px] tracking-[-0.36px] text-[#1c1d38]">{summaryTitle ?? "Summary"}</h3>
              {badge ? <StatusBadge status={badge} size="md" /> : null}
            </div>
            <div className="flex flex-col gap-3">
              {rows.map((r) => (
                <div key={r.label} className="flex flex-col gap-3">
                  {r.dividerBefore ? <div className="h-px w-full bg-[#aaafe4]" /> : null}
                  <div className="flex items-center justify-between gap-4">
                    <span className="shrink-0 text-[14px] leading-[21px] tracking-[-0.28px] text-[#585b8b]">{r.label}</span>
                    <span
                      className={
                        r.emphasis
                          ? "text-[18px] font-semibold leading-[27px] tracking-[-0.36px] text-[#1c1d38]"
                          : r.mono
                            ? "break-all text-right font-[Inter,sans-serif] text-[12px] leading-[18px] tracking-[-0.24px] text-[#585b8b]"
                            : "text-right text-[14px] font-medium leading-[21px] tracking-[-0.28px] text-[#1c1d38]"
                      }
                    >
                      {r.value}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex w-full flex-col gap-3 sm:flex-row">
          <Link href={primary.href} className="flex h-[48px] flex-1 items-center justify-center rounded-[12px] bg-[#2e62ff] px-4 text-[14px] font-medium tracking-[-0.28px] text-white hover:bg-[#2e62ff]/90">
            {primary.label}
          </Link>
          {secondary ? (
            <Link href={secondary.href} className="flex h-[48px] flex-1 items-center justify-center rounded-[12px] border border-[#2e62ff] bg-white px-4 text-[14px] font-medium tracking-[-0.28px] text-[#2e62ff] hover:bg-[#2e62ff]/5">
              {secondary.label}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
