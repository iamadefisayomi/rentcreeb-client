import { Metadata } from "next";
import { ReactNode } from "react";
import BaseLayout from "@/sections/layout";

export const metadata: Metadata = {
  title: "Contact RentCreeb | We're here to help",
  description:
    "Send RentCreeb a message, ask for a call back, open a case about a booking or payment, or find the fastest route to legal help, partnerships and careers.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <BaseLayout>{children}</BaseLayout>;
}
