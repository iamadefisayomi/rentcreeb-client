import { Metadata } from "next";
import { getTransactionByReference } from "@/actions/transactions";
import SuccessModal from "@/sections/transactions/SuccessModal";

/**
 * Paystack's default return address (dashboard "Callback URL", and PAYSTACK_CALLBACK_URL on the backend). The app closes
 * its checkout before this loads; people paying in a browser land here. The payment is confirmed server-side by the
 * webhook and by /payments/verify: this page only shows the result, it never marks anything paid.
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const reference = String(sp.reference || sp.trxref || "").slice(0, 80);
  const valid = /^[A-Za-z0-9_-]{6,80}$/.test(reference);
  const { data: t } = valid ? await getTransactionByReference(reference).catch(() => ({ data: null })) : { data: null };
  const back = { label: "Back to RentCreeb", href: "/" };
  if (!t) {
    return <SuccessModal ok={false} title="Payment received by Paystack"
      subtitle="If you paid in the RentCreeb app, go back to the app: it confirms the payment for you. Otherwise sign in to see it under Transactions. You are never charged twice."
      primary={back} />;
  }
  if (t.status !== "success") {
    return <SuccessModal ok={false} title={t.status === "pending" ? "Payment pending" : "Payment not completed"}
      subtitle={t.status === "pending" ? "We are waiting for Paystack to confirm this payment. Check again in a minute." : "This payment did not go through. You have not been charged."}
      primary={back} secondary={{ label: "View transaction", href: `/dashboard/engagement/transactions/${t.id}` }} />;
  }
  return (
    <SuccessModal title="Payment successful" subtitle="Thank you. Your payment is confirmed and recorded." summaryTitle="Payment summary" badge="paid"
      rows={[
        { label: "For", value: t.title ?? "RentCreeb payment" },
        { label: "Amount paid", value: `₦${Number(t.amount).toLocaleString("en-NG")}`, emphasis: true },
        { label: "Payment method", value: t.channel ? `${t.channel} payment` : "Paystack", dividerBefore: true },
        { label: "Transaction reference", value: t.reference, mono: true },
      ]}
      primary={back} secondary={{ label: "View transaction", href: `/dashboard/engagement/transactions/${t.id}` }} />
  );
}
