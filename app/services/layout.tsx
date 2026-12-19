import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  alternates: { canonical: "/services" },
  title: "Our Services",
  description: "Verified listings, safe inspections and rent payments, RentKeepa, tenancy management, tenant screening and vetted artisans for repairs. Everything tenants, landlords, agents and artisans need, on web, iOS and Android.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
