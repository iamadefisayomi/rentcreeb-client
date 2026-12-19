import { Metadata } from "next";
import BaseLayout from "@/sections/layout";
import { YieldCalculator } from "@/sections/growth/Growth";

export const metadata: Metadata = {alternates: { canonical: "/tools/yield-calculator" },  title: "Rental yield calculator", description: "Gross and net rental yield, NOI and cash-on-cash return for Nigerian property." };

export default function Page() {
  return <BaseLayout><YieldCalculator /></BaseLayout>;
}
