import { Metadata } from "next";
import dayjs from "dayjs";
import Routes from "@/Routes";
import { getTransactionByReference } from "@/actions/transactions";
import SuccessModal from "@/sections/transactions/SuccessModal";

/** Where Paystack returns an agent after paying for a plan (Figma "Agent / Subscription Successful"). */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Subscription Successful" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const reference = sp.reference || sp.trxref || "";
  const { data: t, message } = reference ? await getTransactionByReference(reference) : { data: null, message: "Missing payment reference." };
  const plan = Routes.dashboard["professional tools"]["my plan"];

  if (!t || t.status !== "success") {
    return (
      <SuccessModal
        ok={false}
        title={t?.status === "pending" ? "Payment Pending" : "Payment Not Completed"}
        subtitle={t?.status === "pending" ? "We are still waiting for Paystack to confirm this payment. Check your plan again in a minute." : message || "This payment did not go through. You have not been charged for a plan."}
        primary={{ label: "Go to My Plan", href: plan }}
        secondary={t ? { label: "View Transaction", href: `/dashboard/engagement/transactions/${t.id}` } : undefined}
      />
    );
  }

  const period = t.validFrom && t.validTo ? `${dayjs(t.validFrom).format("MMM D, YYYY")} - ${dayjs(t.validTo).format("MMM D, YYYY")}` : t.validTo ? `Until ${dayjs(t.validTo).format("MMM D, YYYY")}` : "—";
  return (
    <SuccessModal
      title="Subscription Successful"
      subtitle="Your subscription has been activated successfully. Below are your plan details."
      summaryTitle="Plan Summary"
      badge="active"
      rows={[
        { label: "Plan Name", value: t.planName ?? t.title },
        { label: "Amount Paid", value: `₦${t.amount.toLocaleString("en-NG")}`, emphasis: true },
        { label: "Validity Period", value: period, dividerBefore: true },
        { label: "Payment Method", value: t.channel ? `${t.channel} Payment` : "Paystack" },
        { label: "Transaction Reference", value: t.reference, mono: true },
      ]}
      primary={{ label: "Go to Dashboard", href: plan }}
      secondary={{ label: "View Transaction", href: `/dashboard/engagement/transactions/${t.id}` }}
    />
  );
}
