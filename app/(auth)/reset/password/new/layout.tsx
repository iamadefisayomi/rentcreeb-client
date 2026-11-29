import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Choose a new password for your RentCreeb account.",
  // The reset token is in the address: never pass it on to other sites, never index the page.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
