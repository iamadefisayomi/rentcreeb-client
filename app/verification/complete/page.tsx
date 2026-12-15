import { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import Routes from "@/Routes";

/**
 * Where ninja.ng sends people after the NIN, selfie and liveness steps (the flow's redirect_url). Public on purpose: people
 * verifying from the app land here in its browser, usually not signed in to the website. Signed-in website users go
 * straight back to their verification page, which waits for the result. The ?vs_id=&status= ninja.ng adds are only
 * a hint: the result itself comes from the backend (webhook or status check).
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Verification submitted", robots: { index: false, follow: false } };

export default async function Page() {
  const { data: user } = await getCurrentUser().catch(() => ({ data: null as any }));
  if (user) redirect(`${Routes.dashboard["account management"].verification}?checked=1`);
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="size-8" /></span>
      <h1 className="text-sm font-semibold text-slate-800">Verification submitted</h1>
      <p className="text-xs text-muted-foreground">
        Thank you. Close this page and go back to the RentCreeb app: your result will appear there in a few seconds, and we will
        also send you a notification.
      </p>
      <Link href={Routes.login} className="text-[11px] font-medium text-primary">Using the website? Sign in to see your result</Link>
    </main>
  );
}
