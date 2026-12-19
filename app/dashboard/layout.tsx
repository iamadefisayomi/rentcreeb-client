import { Metadata } from "next";
import { ReactNode } from "react";
import DashboardLayout from "./DashboardLayout";
import PageTransition from "@/components/PageTransition";

export const metadata: Metadata = {
  robots: { index: false, follow: false },

  description: "Manage all your activities here",
  title: {
    template: '%s | Rent-House® - Your Trusted Home Rental Partner',
    default: 'Rent-House® - Find Your Perfect Home',
  },
};


export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout>
      <PageTransition>{children}</PageTransition>
    </DashboardLayout>
  );
}
