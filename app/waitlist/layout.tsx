import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  alternates: { canonical: "/waitlist" },
  title: { absolute: "Join the RentCreeb waitlist for early access" },
  description:
    "Get early access to RentCreeb: verified homes, safe inspections and rent payments, RentKeepa rent savings and reliable repairs. Join the waitlist for priority onboarding and launch updates.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
