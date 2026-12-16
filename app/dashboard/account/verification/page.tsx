import { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgeCheck, CalendarCheck, Lock, MessagesSquare } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import { getVerification } from "@/actions/verification";
import Routes from "@/Routes";
import VerificationCenter from "./VerificationCenter";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Identity verification", description: "Verify your identity with your NIN" };

const WHY = [
  [BadgeCheck, "A verified badge", "Tenants and landlords can see you are who you say you are."],
  [CalendarCheck, "Full access", "Book inspections, publish listings, use RentKeepa and take payments."],
  [MessagesSquare, "More responses", "People reply faster to verified profiles."],
  [Lock, "A safer platform", "Verification keeps scammers and fake listings off RentCreeb."],
] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ paid?: string; checked?: string; reference?: string; trxref?: string }> }) {
  const [{ data: user }, state, { paid, checked, reference, trxref }] = await Promise.all([getCurrentUser(), getVerification(), searchParams]);
  if (!user) redirect(Routes.login);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">Identity verification</h1>
        <p className="text-xs text-muted-foreground">One verification works on the website and in the RentCreeb app.</p>
      </div>
      <VerificationCenter state={state.success ? state.data : null} returnedFromPayment={paid === "1"} paymentReference={reference ?? trxref} returnedFromCheck={checked === "1"} />
      <section className="grid gap-3 sm:grid-cols-2">
        {WHY.map(([Icon, t, b]) => (
          <div key={t} className="flex items-start gap-3 rounded-2xl border bg-white p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
            <span><span className="block text-xs font-semibold text-slate-800">{t}</span><span className="text-[11px] text-muted-foreground">{b}</span></span>
          </div>
        ))}
      </section>
    </div>
  );
}
