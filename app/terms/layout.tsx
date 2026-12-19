import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms of Service",
  description: "The terms that govern your use of RentCreeb: accounts, listings and inspections, payments and payment protection, RentKeepa, artisans, reviews and more.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
