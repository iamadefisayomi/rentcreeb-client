import LegalDocument from "@/components/LegalDocument";
import { COOKIE_CATEGORIES, PRIVACY } from "@/lib/legal";

/** Privacy Policy: the same text as the RentCreeb app (lib/legal.ts), plus the app's cookie categories. */
export default function PrivacyPage() {
  return (
    <LegalDocument
      doc={PRIVACY}
      extraTitle="Cookies and similar technologies"
      extra={
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">
            RentCreeb uses these categories. Only strictly necessary ones are always on; the others stay off unless you say yes. Change your choice any time with Cookie settings at the bottom of any page, or in Cookie Preferences in the app.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {COOKIE_CATEGORIES.map((c) => (
              <li key={c.key} className="flex flex-col gap-1 rounded-xl border bg-slate-50 p-4">
                <span className="flex items-center justify-between text-xs font-semibold text-slate-900">
                  {c.title}
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{c.locked ? "Always on" : "Optional"}</span>
                </span>
                <span className="text-[11px] leading-relaxed text-muted-foreground">{c.body}</span>
              </li>
            ))}
          </ul>
        </>
      }
    />
  );
}
