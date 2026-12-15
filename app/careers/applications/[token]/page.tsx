import type { Metadata } from "next";
import Link from "next/link";
import BaseLayout from "@/sections/layout";
import ApplicationPortal from "@/sections/careers/ApplicationPortal";
import FindApplication from "@/sections/careers/FindApplication";
import { getApplication } from "@/lib/careers";

// Private to the applicant: never cached, never indexed, and the link isn't passed on to other sites.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your application | RentCreeb Careers", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ApplicationStatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = await getApplication(token);
  return (
    <BaseLayout>
      <div className="w-full bg-slate-50 px-4 py-8 md:py-12">
        <div className="mx-auto w-full max-w-3xl">
          {data ? <ApplicationPortal token={token} data={data} /> : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 rounded-2xl border bg-white p-6">
                <h1 className="text-lg font-semibold text-slate-800">This link is not valid any more</h1>
                <p className="text-xs leading-relaxed text-muted-foreground">Application links can be replaced for your security. Enter the email you applied with and we will send you the current link.</p>
              </div>
              <FindApplication />
              <Link href="/careers" className="text-center text-[11px] font-medium text-primary hover:underline">See open roles</Link>
            </div>
          )}
        </div>
      </div>
    </BaseLayout>
  );
}
