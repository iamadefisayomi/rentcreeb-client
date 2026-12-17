import Link from "next/link";
import type { ReactNode } from "react";
import BaseLayout from "@/sections/layout";
import type { LegalDoc } from "@/lib/legal";

const slug = (s: string) => s.toLowerCase().replace(/^\d+\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** Terms / Privacy page: header, contents list (sticky on desktop), sections, and links to the other documents. */
export default function LegalDocument({ doc, extra, extraTitle }: { doc: LegalDoc; extra?: ReactNode; extraTitle?: string }) {
  const toc = [...doc.sections.map((s) => s.heading), ...(extra && extraTitle ? [extraTitle] : [])];
  const other = doc.title === "Privacy Policy" ? { href: "/terms", label: "Terms of Service" } : { href: "/privacy", label: "Privacy Policy" };

  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <header className="w-full bg-slate-950">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-2 px-4 py-12 md:py-16">
            <p className="text-xs font-medium uppercase text-blue-400">Legal</p>
            <h1 className="text-2xl font-semibold text-white md:text-3xl">{doc.title}</h1>
            <p className="text-[11px] text-slate-400">Last updated {doc.updated}</p>
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-8xl grid-cols-1 gap-8 px-4 py-10 md:grid-cols-[220px_minmax(0,1fr)] md:py-14">
          <nav aria-label="Contents" className="md:sticky md:top-24 md:self-start">
            <p className="mb-3 text-xs font-semibold text-slate-800">Contents</p>
            <ol className="flex flex-col gap-2 border-l border-slate-200">
              {toc.map((h) => (
                <li key={h}>
                  <a href={`#${slug(h)}`} className="-ml-px block border-l border-transparent pl-3 text-[11px] text-muted-foreground hover:border-primary hover:text-primary">
                    {h}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="flex max-w-3xl flex-col gap-8 rounded-2xl border bg-white p-6 md:p-10">
            <p className="text-xs leading-relaxed text-slate-700">{doc.intro}</p>
            {doc.sections.map((s) => (
              <section key={s.heading} id={slug(s.heading)} className="flex scroll-mt-24 flex-col gap-3">
                <h2 className="text-sm font-semibold text-slate-900">{s.heading}</h2>
                {s.body.length > 1 && doc.title === "Privacy Policy" ? (
                  <ul className="flex list-disc flex-col gap-2 pl-4">
                    {s.body.map((p) => <li key={p} className="text-xs leading-relaxed text-muted-foreground">{p}</li>)}
                  </ul>
                ) : (
                  s.body.map((p) => <p key={p} className="text-xs leading-relaxed text-muted-foreground">{p}</p>)
                )}
              </section>
            ))}
            {extra && extraTitle && (
              <section id={slug(extraTitle)} className="flex scroll-mt-24 flex-col gap-3">
                <h2 className="text-sm font-semibold text-slate-900">{extraTitle}</h2>
                {extra}
              </section>
            )}
            <footer className="flex flex-col gap-1 border-t pt-6 text-[11px] text-muted-foreground">
              <p>
                Questions? Email{" "}
                <a href="mailto:support@rentcreeb.com" className="font-medium text-primary hover:underline">support@rentcreeb.com</a>{" "}
                or use Contact Support in the RentCreeb app. Privacy and data requests:{" "}
                <a href="mailto:privacy@rentcreeb.com" className="font-medium text-primary hover:underline">privacy@rentcreeb.com</a>. Legal notices:{" "}
                <a href="mailto:legal@rentcreeb.com" className="font-medium text-primary hover:underline">legal@rentcreeb.com</a>.
              </p>
              <p>
                See also our <Link href={other.href} className="font-medium text-primary hover:underline">{other.label}</Link>.
              </p>
            </footer>
          </article>
        </div>
      </div>
    </BaseLayout>
  );
}
