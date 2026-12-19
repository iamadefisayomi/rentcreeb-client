import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Minimal Markdown for staff-written guides: headings, paragraphs, lists, quotes, bold, italic, code and links.
 * Builds React elements (never raw HTML), and links may only be site paths or https URLs, so a guide can't inject
 * script. External links open normally with rel="noopener".
 */
const safeHref = (u: string) => (/^\/(?!\/)/.test(u) || /^https:\/\//.test(u) ? u : null);
export const headingId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

function inline(text: string, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0; let m: RegExpExecArray | null; let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0]; const k = `${key}-${n++}`;
    if (t.startsWith("**")) out.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("`")) out.push(<code key={k} className="rounded bg-slate-100 px-1">{t.slice(1, -1)}</code>);
    else if (t.startsWith("[")) {
      const [, label, url] = t.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? [];
      const href = url ? safeHref(url) : null;
      if (!href) out.push(label ?? t);
      else if (href.startsWith("/")) out.push(<Link key={k} href={href} className="text-primary underline underline-offset-2">{label}</Link>);
      else out.push(<a key={k} href={href} rel="noopener" className="text-primary underline underline-offset-2">{label}</a>);
    } else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
      {blocks.map((b, i) => {
        const h = b.match(/^(#{1,3})\s+(.+)$/);
        if (h && !b.includes("\n")) {
          const text = h[2].trim();
          return h[1].length <= 2
            ? <h2 key={i} id={headingId(text)} className="mt-2 text-lg font-semibold text-slate-900">{inline(text, `h${i}`)}</h2>
            : <h3 key={i} id={headingId(text)} className="text-base font-semibold text-slate-900">{inline(text, `h${i}`)}</h3>;
        }
        const lines = b.split("\n");
        if (lines.every((l) => /^[-*]\s+/.test(l))) return <ul key={i} className="list-disc space-y-1 pl-5">{lines.map((l, j) => <li key={j}>{inline(l.replace(/^[-*]\s+/, ""), `u${i}${j}`)}</li>)}</ul>;
        if (lines.every((l) => /^\d+\.\s+/.test(l))) return <ol key={i} className="list-decimal space-y-1 pl-5">{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\.\s+/, ""), `o${i}${j}`)}</li>)}</ol>;
        if (lines.every((l) => l.startsWith(">"))) return <blockquote key={i} className="border-l-4 border-primary/40 pl-4 italic">{inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "), `q${i}`)}</blockquote>;
        return <p key={i}>{inline(lines.join(" "), `p${i}`)}</p>;
      })}
    </div>
  );
}

/** Second-level headings, for an "In this guide" list. */
export const outline = (source: string) => source.split("\n").map((l) => l.match(/^#{1,2}\s+(.+)$/)?.[1]?.trim()).filter((x): x is string => !!x).map((t) => ({ text: t, id: headingId(t) }));
