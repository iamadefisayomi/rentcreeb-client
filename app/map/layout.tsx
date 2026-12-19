import { Metadata } from "next";
import { ReactNode } from "react";
import BaseLayout from "@/sections/layout";

export const metadata: Metadata = {
  alternates: { canonical: "/map" },
  title: "Map search: homes near you",
  description: "Search homes for rent and sale on a map of Nigeria. Move the map, pick a neighbourhood and filter by price, bedrooms and type.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <BaseLayout disableFooter>{children}</BaseLayout>;
}
