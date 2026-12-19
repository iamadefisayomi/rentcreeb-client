"use client";

import { ReactNode, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MessageCircleQuestion } from "lucide-react";
import BaseLayout from "@/sections/layout";
import HomeFilterForm from "@/sections/SearchForms/HomeFilterForm";
import { HomeSearchBox } from "@/sections/SearchForms/HomeSearchBox";
import Routes from "@/Routes";
import SortProperties from "./SortPropertyDropdown";

const TABS = [
  { href: Routes.rent, title: "Homes for rent", body: "Verified rentals with the full cost to move in. Book an inspection safely: your fee is held until the visit is confirmed." },
  { href: Routes.buy, title: "Homes for sale", body: "Houses, apartments and land for sale from verified agents and owners." },
  { href: "/short-let", title: "Short lets", body: "Furnished homes for nightly, weekly and monthly stays." },
];

/** Shared shell of /for-rent, /for-sale and /short-let: header with search, filters on the left, results on the right. */
/** On location/category pages (e.g. /for-rent/apartments/lagos) the server passes that page's heading, summary and breadcrumbs. */
export default function ListingsLayout({ children, heading, intro, crumbs }: { children: ReactNode; heading?: string; intro?: string | null; crumbs?: { name: string; path: string }[] }) {
  const pathname = usePathname() ?? "";
  const current = TABS.find((t) => pathname.startsWith(t.href)) ?? TABS[0];

  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <section className="relative w-full overflow-hidden bg-gradient-to-b from-slate-950 to-slate-900 px-4 pb-6 pt-8 md:pb-8 md:pt-10">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/25 blur-3xl" />
          <div className="relative mx-auto flex w-full max-w-8xl flex-col gap-5">
            <div>
              <div className="flex max-w-2xl flex-col gap-1.5">
                {crumbs && crumbs.length > 2 ? (
                  <nav aria-label="Breadcrumb">
                    <ol className="flex flex-wrap items-center gap-1 text-[11px] text-slate-400">
                      {crumbs.map((c, i) => (
                        <li key={c.path} className="flex items-center gap-1">
                          {i > 0 ? <span aria-hidden>/</span> : null}
                          {i === crumbs.length - 1 ? <span aria-current="page" className="text-slate-300">{c.name}</span> : <Link href={c.path} className="hover:text-white">{c.name}</Link>}
                        </li>
                      ))}
                    </ol>
                  </nav>
                ) : null}
                <h1 className="text-2xl font-semibold text-white md:text-3xl">{heading ?? current.title}</h1>
                <p className="text-xs leading-relaxed text-slate-400">{intro ?? current.body}</p>
              </div>
            </div>
            <div className="w-full">
              <HomeSearchBox />
            </div>
          </div>
        </section>

        <div className="mx-auto flex w-full max-w-8xl items-start gap-6 px-4 py-6 md:py-8">
          <aside aria-label="Filters" className="sticky top-20 hidden w-64 shrink-0 flex-col gap-4 md:flex lg:w-72">
            {/* The filter panel scrolls on its own (its title row stays pinned), so the help card below stays in view. */}
            <div tabIndex={0} aria-label="Filter options" className="scrollbar-dark max-h-[max(16rem,calc(100vh-17rem))] overflow-y-auto overscroll-contain rounded-3xl bg-slate-900">
              <HomeFilterForm />
            </div>
            <div className="flex flex-col gap-2 rounded-3xl border bg-white p-5">
              <MessageCircleQuestion aria-hidden className="size-6 text-primary" />
              <h2 className="text-sm font-semibold text-slate-900">Can&apos;t find the right home?</h2>
              <p className="text-[11px] leading-relaxed text-muted-foreground">Tell us what you need and where, and we&apos;ll help you look.</p>
              <Link href={Routes.contact} className="mt-1 text-[11px] font-medium text-primary underline underline-offset-2">Tell us what you&apos;re looking for</Link>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
        </div>
      </div>
    </BaseLayout>
  );
}

/** Results bar: how many homes match, and the sort order (kept in the URL). */
export function ListingToolbar({ total, shown }: { total: number | null; shown: number }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const sortBy = searchParams.get("sortBy") || "newest";
  const filters = [...searchParams.keys()].filter((k) => !["sortBy", "page", "limit"].includes(k)).length;

  const setSort = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sortBy", value);
    startTransition(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false }));
  };

  const count = total ?? shown;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-slate-600" aria-live="polite">
        <span className="text-sm font-semibold text-slate-900">{count.toLocaleString("en-NG")}</span> {count === 1 ? "home" : "homes"}
        {filters > 0 && (
          <>
            {" "}match your search ·{" "}
            <Link href={pathname ?? "/"} className="text-primary underline underline-offset-2">Clear filters</Link>
          </>
        )}
      </p>
      <SortProperties currentSort={sortBy} onSortChange={setSort} isPending={isPending} />
    </div>
  );
}
