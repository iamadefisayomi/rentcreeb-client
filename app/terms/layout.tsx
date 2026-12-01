import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Terms of Service | RentCreeb",
  description: "The terms that govern your use of RentCreeb: accounts, listings and inspections, payments and payment protection, RentKeepa, artisans, reviews and more.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
