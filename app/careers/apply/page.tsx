import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BaseLayout from "@/sections/layout";
import ApplicationForm from "@/sections/careers/ApplicationForm";
import FindApplication from "@/sections/careers/FindApplication";

export const metadata: Metadata = {
  alternates: { canonical: "/careers/apply" },
  title: "General application · Careers",
  description: "Send RentCreeb a general application. Upload your CV and tell us where you could help.",
};

/** General application (not for a specific role). Google sign-in first (see ApplicationForm). */
export default function GeneralApplicationPage() {
  return (
    <BaseLayout>
      <div className="w-full bg-slate-50 px-4 py-10 md:py-14">
        <div className="mx-auto grid w-full max-w-8xl items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-4">
            <Link href="/careers" className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-primary"><ArrowLeft className="size-3.5" /> All open roles</Link>
            <ApplicationForm />
          </div>
          <aside className="flex flex-col gap-4 lg:pt-8">
            <div className="flex flex-col gap-2 rounded-2xl border bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-800">What happens next</h3>
              <p className="text-[11px] leading-relaxed text-muted-foreground">We keep every general application on file. When a role fits your skills, we will contact you through your private application page and by email.</p>
            </div>
            <FindApplication />
          </aside>
        </div>
      </div>
    </BaseLayout>
  );
}
