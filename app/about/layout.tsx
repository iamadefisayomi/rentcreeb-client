import { Metadata } from "next";
import { ReactNode } from "react";
import BaseLayout from "@/sections/layout";

export const metadata: Metadata = {
  title: "About RentCreeb | Renting in Nigeria, made simple, safe and fair",
  description:
    "RentCreeb is one platform for tenants, landlords, agents, property managers, artisans and developers: verified homes, safe inspections, protected payments, RentKeepa rent savings, repairs and more. Meet the team and see what we stand for.",
  openGraph: {
    title: "About RentCreeb",
    description: "Renting in Nigeria, made simple, safe and fair. Our mission, what we offer and the team behind it.",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630 }],
  },
};

export default function Layout({ children }: { children: ReactNode }) {
  return <BaseLayout>{children}</BaseLayout>;
}
