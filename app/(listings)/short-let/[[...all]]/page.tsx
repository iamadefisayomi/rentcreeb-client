import { redirect } from "next/navigation";

/** Shortlets have their own booking experience at /stays (nightly prices, dates, instant booking). */
export default function ShortLet() {
  redirect("/stays");
}
