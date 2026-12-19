import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy",
  description: "What personal data RentCreeb collects, why, who we share it with, how long we keep it and your rights under the Nigeria Data Protection Act 2023.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
