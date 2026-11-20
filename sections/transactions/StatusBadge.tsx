import { cn } from "@/lib/utils";

/** Success / Pending / Failed / Active pill (Figma "StatusBadge"). */
const STYLES: Record<string, string> = {
  success: "bg-[#f0fdf4] border-[#b9f8cf] text-[#008236]",
  pending: "bg-[#fefce8] border-[#fff085] text-[#a65f00]",
  failed: "bg-[#fef2f2] border-[#ffc9c9] text-[#c10007]",
  active: "bg-[#eff6ff] border-[#bedbff] text-[#2e62ff]",
};
const LABEL: Record<string, string> = { success: "Success", pending: "Pending", failed: "Failed", active: "Active" };

export default function StatusBadge({ status, size = "sm", className }: { status: keyof typeof STYLES | string; size?: "sm" | "md"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "h-[25px] px-[9px] text-[10px] leading-[15px] tracking-[-0.24px]" : "h-[32px] px-[13px] text-[12px] leading-[18px] tracking-[-0.24px]",
        STYLES[status] ?? STYLES.pending,
        className,
      )}
    >
      {LABEL[status] ?? status}
    </span>
  );
}
