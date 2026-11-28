import { cn } from "@/lib/utils";

/** Payment status pill. */
const STYLES: Record<string, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  failed: "border-red-200 bg-red-50 text-red-700",
  refunded: "border-slate-200 bg-slate-100 text-slate-600",
  active: "border-blue-200 bg-blue-50 text-primary",
};
const LABEL: Record<string, string> = { success: "Successful", pending: "Pending", failed: "Failed", refunded: "Refunded", active: "Active" };

export default function StatusBadge({ status, size = "sm", className }: { status: string; size?: "sm" | "md"; className?: string }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full border font-medium", size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]", STYLES[status] ?? STYLES.pending, className)}>
      {LABEL[status] ?? status}
    </span>
  );
}
