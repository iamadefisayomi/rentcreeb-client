/**
 * A role's description as written in the admin dashboard: "### " or "**…**" lines are headings, "- " lines are
 * bullet points, everything else is a paragraph. Plain text only (no HTML is ever rendered).
 */
export default function RoleDescription({ text }: { text: string }) {
  const blocks: ({ kind: "h"; text: string } | { kind: "p"; text: string } | { kind: "ul"; items: string[] })[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const h = /^#{1,4}\s+(.+)$/.exec(line) ?? /^\*\*(.+?)\*\*$/.exec(line);
    const li = /^[-•*]\s+(.+)$/.exec(line);
    if (h) blocks.push({ kind: "h", text: h[1] });
    else if (li) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(li[1]); else blocks.push({ kind: "ul", items: [li[1]] });
    } else blocks.push({ kind: "p", text: line });
  }
  return (
    <div className="flex flex-col gap-3 text-xs leading-relaxed text-slate-700">
      {blocks.map((b, i) =>
        b.kind === "h" ? <h3 key={i} className="mt-4 text-sm font-semibold text-slate-800 first:mt-0">{b.text}</h3>
          : b.kind === "ul" ? (
            <ul key={i} className="flex flex-col gap-1.5">
              {b.items.map((t, j) => <li key={j} className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary" /><span>{t}</span></li>)}
            </ul>
          ) : <p key={i}>{b.text}</p>)}
    </div>
  );
}
