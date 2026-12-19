import { Metadata } from "next";
import { ReactNode } from "react";
import BaseLayout from "@/sections/layout";

export const metadata: Metadata = {
  alternates: { canonical: "/gallery" },
  title: "Gallery: photos of homes on RentCreeb",
  description: "Browse photos of real homes for rent, for sale and for short stays on RentCreeb, and open any home to see its price and location.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <BaseLayout>{children}</BaseLayout>;
}
