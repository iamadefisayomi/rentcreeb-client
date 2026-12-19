import { Metadata } from "next";
import { getTransactionByReference } from "@/actions/transactions";
import SuccessModal from "@/sections/transactions/SuccessModal";
import TrackOnMount from "@/components/TrackOnMount";

/** Where Paystack returns a tenant after paying an inspection fee (Figma "Tenant / Subscription Successful"). */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Inspection Booked" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const reference = sp.reference || sp.trxref || "";
  const { data: t, message } = reference ? await getTransactionByReference(reference) : { data: null, message: sp.error || "Missing payment reference." };

  if (!t || t.status !== "success") {
    return (
      <SuccessModal
        ok={false}
        title={t?.status === "pending" ? "Payment Pending" : "Booking Not Completed"}
        subtitle={t?.status === "pending" ? "We are still waiting for Paystack to confirm this payment. Check My Transactions again in a minute." : sp.error || message || "This payment did not go through, so the inspection was not booked."}
        primary={{ label: "Go to Dashboard", href: "/dashboard/engagement/transactions" }}
        secondary={sp.propertyId ? { label: "Back to Property", href: `/property/${sp.propertyId}` } : undefined}
      />
    );
  }

  const when = [sp.date, sp.time].filter(Boolean).join(" • ");
  return (
    <>
    <TrackOnMount name="inspection_booked" once={t.reference} props={{ label: "inspection", value: Math.round(Number(t.amount) || 0) }} />
    <SuccessModal
      title="Inspection Booked"
      subtitle="Your payment was successful. The agent will confirm your inspection; your inspection code appears in your bookings once they do. Never share it before you arrive."
      summaryTitle="Booking Summary"
      badge="success"
      rows={[
        { label: "Booking", value: "Inspection Booking" },
        { label: "Amount Paid", value: `₦${t.amount.toLocaleString("en-NG")}`, emphasis: true },
        ...(t.property ? [{ label: "Property", value: t.property.title, dividerBefore: true }] : []),
        ...(when ? [{ label: "Inspection Date", value: when, dividerBefore: !t.property }] : []),
        ...(t.counterparty ? [{ label: "Agent", value: t.counterparty }] : []),
        { label: "Payment Method", value: t.channel ? `${t.channel} Payment` : "Paystack" },
        { label: "Transaction Reference", value: t.reference, mono: true },
      ]}
      primary={{ label: "Go to Dashboard", href: "/dashboard/engagement/transactions" }}
      secondary={{ label: "View Transaction", href: `/dashboard/engagement/transactions/${t.id}` }}
    />
    </>
  );
}
