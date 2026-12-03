"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import {
  addJournal, askAssistant, cancelCampaign, commitImport, connectBooks, createCampaign, decideSuggestion, disconnectBooks, mapAccount, optOut, previewCampaign, previewImport,
  reverseJournal, sendCampaign, syncBooks, undoImport,
} from "@/actions/businessTools";

const naira = (k: number) => `₦${Math.round(Number(k ?? 0) / 100).toLocaleString("en-NG")}`;
const Pill = ({ s, tone }: { s: string; tone?: "ok" | "warn" | "bad" }) => <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", tone === "ok" ? "bg-emerald-50 text-emerald-700" : tone === "warn" ? "bg-amber-50 text-amber-700" : tone === "bad" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600")}>{s}</span>;
const Card = ({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) => <section className={cn("flex flex-col gap-2 rounded-2xl border bg-white p-4", className)}>{title && <h2 className="text-sm font-semibold text-slate-800">{title}</h2>}{children}</section>;
const Chip = ({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) => <button type="button" onClick={onClick} className={cn("rounded-full border px-3 py-1 text-[11px]", on ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}>{children}</button>;
const inputCls = "w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-primary";
function useRun() {
  const { setAlert } = useAlert(); const router = useRouter(); const [pending, start] = useTransition();
  const run = (fn: () => Promise<any>, after?: (r: any) => void) => start(async () => {
    const r = await fn();
    if (!r.success) { setAlert(r.message, "error"); return; }
    if (r.message) setAlert(r.message, "success");
    after?.(r); router.refresh();
  });
  return { run, pending, router, setAlert };
}
const SOURCE_LABEL: Record<string, string> = { tenants: "My tenants", leads: "My leads (agreed to marketing)", contacts: "My contacts", buyers: "My buyers", dev_leads: "Project enquiries", customers: "My customers" };
const TONE: Record<string, "ok" | "warn" | "bad" | undefined> = { sent: "ok", sending: "warn", scheduled: "warn", failed: "bad" };

// ───────── Campaigns ─────────
export function CampaignsView({ data }: { data: any }) {
  const { run, pending, setAlert } = useRun();
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [source, setSource] = useState<string>(data.sources?.[0] ?? "");
  const [state, setState] = useState<"all" | "overdue" | "expiring">("all");
  const [subject, setSubject] = useState(""); const [body, setBody] = useState(""); const [when, setWhen] = useState("");
  const [prev, setPrev] = useState<any>(null);
  const audience = { source, ...(source === "tenants" && state !== "all" ? { state } : {}) };
  useEffect(() => {
    if (!source) return;
    const t = setTimeout(async () => { const r = await previewCampaign({ channel, audience, body }); setPrev(r.success ? r.data : null); }, 400);
    return () => clearTimeout(t);
  }, [channel, source, state, body]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = channel === "email" ? data.emailReady : data.smsReady;
  const tooLong = channel === "sms" && body.length > 480;
  const submit = (send: boolean) => {
    if (send && !confirm(`Send to ${prev?.reachable ?? 0} people?${channel === "sms" ? ` ${naira(prev?.costKobo ?? 0)} is paid from your wallet.` : ""}`)) return;
    run(() => createCampaign({ channel, audience, subject: channel === "email" ? subject.trim() || (send ? undefined : "Update") : undefined, body: body.trim(), scheduledAt: when ? new Date(when).toISOString() : undefined, send }),
      (r) => { setBody(""); setSubject(""); setAlert(send ? (r.data.sent?.chargedKobo ? `Sending to ${r.data.sent.recipients}. ${naira(r.data.sent.chargedKobo)} paid from your wallet.` : `Sending to ${r.data.sent?.recipients} people`) : "Draft saved", "success"); });
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">Campaigns go only to people you already work with. Every message has a stop link, and people who opt out are never messaged again. Email is free (up to 5 campaigns a day); SMS costs {naira(data.smsPriceKobo)} per message from your wallet ({naira(data.walletKobo)} available). Anything not delivered is credited back.</p>
      {!data.sources?.length ? <Card><p className="text-xs text-muted-foreground">No one to message yet. Campaigns go to your tenants, leads, buyers or customers.</p></Card> : (
        <Card title="New campaign">
          <div className="flex flex-wrap gap-1"><Chip on={channel === "email"} onClick={() => setChannel("email")}>Email (free)</Chip><Chip on={channel === "sms"} onClick={() => setChannel("sms")}>SMS ({naira(data.smsPriceKobo)} each)</Chip></div>
          {!ready && <p className="text-[11px] text-amber-700">{channel === "sms" ? "SMS" : "Email"} sending isn’t switched on yet. You can save a draft.</p>}
          <div className="flex flex-wrap gap-1">{data.sources.map((x: string) => <Chip key={x} on={source === x} onClick={() => setSource(x)}>{SOURCE_LABEL[x] ?? x}</Chip>)}</div>
          {source === "tenants" && <div className="flex flex-wrap gap-1">{([["all", "All active tenants"], ["overdue", "Rent overdue"], ["expiring", "Lease ending in 60 days"]] as const).map(([k, l]) => <Chip key={k} on={state === k} onClick={() => setState(k)}>{l}</Chip>)}</div>}
          {prev && <p className="text-xs text-slate-700"><b>{prev.reachable}</b> will get it{prev.noContact ? ` · ${prev.noContact} without contact details` : ""}{prev.optedOut ? ` · ${prev.optedOut} opted out` : ""}{channel === "sms" ? ` · ${prev.segments ?? 1} part${(prev.segments ?? 1) > 1 ? "s" : ""} each · costs ${naira(prev.costKobo)}` : ""}</p>}
          {channel === "email" && <input className={inputCls} placeholder="Subject" value={subject} maxLength={160} onChange={(e) => setSubject(e.target.value)} />}
          <textarea className={cn(inputCls, "min-h-32")} placeholder="Message. {name} becomes each person’s name. A stop link is added." value={body} maxLength={channel === "sms" ? 480 : 20000} onChange={(e) => setBody(e.target.value)} />
          {channel === "sms" && <p className={cn("text-[11px]", tooLong ? "text-red-600" : "text-muted-foreground")}>{body.length}/480</p>}
          <label className="flex items-center gap-2 text-[11px] text-muted-foreground">Send later (optional) <input type="datetime-local" className="rounded-lg border px-2 py-1 text-[11px]" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
          <div className="flex gap-2">
            <Button size="sm" disabled={pending || !ready || !prev?.reachable || body.trim().length < 2 || tooLong || (channel === "email" && !subject.trim())} onClick={() => submit(true)}>{when ? "Schedule" : "Send"}</Button>
            <Button size="sm" variant="outline" disabled={pending || body.trim().length < 2} onClick={() => submit(false)}>Save draft</Button>
          </div>
        </Card>
      )}
      <Card title="Your campaigns">
        {!(data.campaigns ?? []).length ? <p className="text-xs text-muted-foreground">None yet.</p> : (
          <table className="w-full text-xs"><tbody>
            {data.campaigns.map((c: any) => (
              <tr key={c.id} className="border-t align-top">
                <td className="py-2 pr-2"><div className="font-medium text-slate-800">{c.subject || String(c.body).slice(0, 60)}</div><div className="text-muted-foreground">{c.channel === "sms" ? "SMS" : "Email"} · {SOURCE_LABEL[c.audience?.source] ?? ""} · {new Date(c.created_at).toLocaleDateString("en-NG")}</div></td>
                <td className="py-2 pr-2"><Pill s={c.status} tone={TONE[c.status]} /></td>
                <td className="py-2 pr-2 text-right">{c.recipient_count ? `${c.sent_count}/${c.recipient_count}` : "–"}{c.charged_kobo ? <div className="text-muted-foreground">{naira(c.charged_kobo - c.refunded_kobo)}</div> : null}</td>
                <td className="py-2 text-right">
                  {c.status === "draft" && <Button size="sm" variant="outline" disabled={pending} onClick={() => confirm("Send this draft now?") && run(() => sendCampaign(c.id))}>Send</Button>}
                  {["draft", "scheduled"].includes(c.status) && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => cancelCampaign(c.id))}>{c.status === "draft" ? "Delete" : "Cancel"}</Button>}
                </td>
              </tr>
            ))}
          </tbody></table>
        )}
      </Card>
    </div>
  );
}

// ───────── Accounting ─────────
export function AccountingView({ data, from, to }: { data: any; from: string; to: string }) {
  const { run, pending, router, setAlert } = useRun();
  const [f, setF] = useState(from); const [t, setT] = useState(to);
  const pl = data.reports?.profitAndLoss;
  const dl = (format: string) => `/api/tools/download?path=accounting/export&format=${format}&from=${from}&to=${to}`;
  const [j, setJ] = useState({ date: new Date().toISOString().slice(0, 10), memo: "", amount: "", dr: "expense:other", cr: "asset:bank" });
  const accounts: any[] = data.accounts ?? [];
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const groups = [...(data.reports?.byProperty ?? []), ...(data.reports?.byProject ?? [])];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2 text-xs">
        <label className="flex flex-col gap-1">From<input type="date" className={inputCls} value={f} onChange={(e) => setF(e.target.value)} /></label>
        <label className="flex flex-col gap-1">To<input type="date" className={inputCls} value={t} onChange={(e) => setT(e.target.value)} /></label>
        <Button size="sm" variant="outline" onClick={() => router.push(`?from=${f}&to=${t}`)}>Show</Button>
      </div>
      {pl && <div className="grid grid-cols-3 gap-2">
        {[["Income", pl.totalIncomeKobo], ["Expenses", pl.totalExpensesKobo], ["Net profit", pl.netKobo]].map(([l, v]) => <Card key={l as string}><span className="text-[11px] text-muted-foreground">{l}</span><span className={cn("text-base font-semibold", l === "Net profit" && (v as number) < 0 && "text-red-600")}>{naira(v as number)}</span></Card>)}
      </div>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Profit and loss">
          {pl?.income?.map((a: any) => <div key={a.account} className="flex justify-between text-xs"><span>{a.name}</span><span>{naira(a.amountKobo)}</span></div>)}
          <div className="mt-2 text-xs font-semibold">Expenses</div>
          {pl?.expenses?.length ? pl.expenses.map((a: any) => <div key={a.account} className="flex justify-between text-xs"><span>{a.name}</span><span>{naira(a.amountKobo)}</span></div>) : <p className="text-xs text-muted-foreground">None recorded</p>}
          <p className="mt-2 text-[11px] text-muted-foreground">{data.reports?.note}</p>
        </Card>
        <Card title="By property and project">
          {!groups.length ? <p className="text-xs text-muted-foreground">Nothing tagged to a property or project in this period.</p> : groups.map((g: any) => <div key={g.id} className="flex justify-between gap-2 text-xs"><span className="truncate">{g.title}</span><span>{naira(g.totalIncomeKobo)} in · {naira(g.netKobo)} net</span></div>)}
        </Card>
      </div>
      <Card title="Export your books">
        <p className="text-xs text-muted-foreground">The journal for {from} to {to}, ready to import. Your own account codes (below) are used when set.</p>
        <div className="flex flex-wrap gap-2">{[["xlsx", "Excel"], ["csv", "CSV"], ["quickbooks", "QuickBooks"], ["xero", "Xero"], ["sage", "Sage"]].map(([k, l]) => <a key={k} href={dl(k)} className="rounded-xl border px-3 py-1.5 text-xs hover:bg-slate-50">{l}</a>)}</div>
      </Card>
      <Card title="Live sync">
        {(data.providers ?? []).map((p: any) => (
          <div key={p.provider} className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium">{p.provider === "xero" ? "Xero" : "QuickBooks"} {p.status === "connected" ? <Pill s="connected" tone="ok" /> : null}{p.last_error ? <span className="ml-1 text-red-600">{p.last_error}</span> : null}</span>
            {!p.available ? <span className="text-muted-foreground">Coming soon. Use the export for now.</span> : p.status === "connected" ? <span className="flex items-center gap-2">
              <input type="month" className="rounded-lg border px-2 py-1 text-[11px]" value={period} onChange={(e) => setPeriod(e.target.value)} />
              <Button size="sm" disabled={pending} onClick={() => run(() => syncBooks(p.provider, period), (r) => setAlert(r.data?.note ?? "Sent", "success"))}>Send month</Button>
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => disconnectBooks(p.provider))}>Disconnect</Button>
            </span> : <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => connectBooks(p.provider), (r) => { window.location.href = r.data.url; })}>Connect</Button>}
          </div>
        ))}
      </Card>
      <Card title="Add a journal (things not on RentCreeb)">
        <div className="grid gap-2 md:grid-cols-5">
          <input type="date" className={inputCls} value={j.date} onChange={(e) => setJ({ ...j, date: e.target.value })} />
          <input className={cn(inputCls, "md:col-span-2")} placeholder="What was it?" value={j.memo} maxLength={300} onChange={(e) => setJ({ ...j, memo: e.target.value })} />
          <input className={inputCls} placeholder="Amount (₦)" inputMode="decimal" value={j.amount} onChange={(e) => setJ({ ...j, amount: e.target.value })} />
          <span />
          <label className="flex flex-col gap-1 text-[11px] md:col-span-2">Money went to (debit)<select className={inputCls} value={j.dr} onChange={(e) => setJ({ ...j, dr: e.target.value })}>{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}</select></label>
          <label className="flex flex-col gap-1 text-[11px] md:col-span-2">Money came from (credit)<select className={inputCls} value={j.cr} onChange={(e) => setJ({ ...j, cr: e.target.value })}>{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}</select></label>
          <Button size="sm" className="self-end" disabled={pending || j.memo.trim().length < 2 || j.dr === j.cr || !(Number(j.amount.replace(/,/g, "")) > 0)}
            onClick={() => { const k = Math.round(Number(j.amount.replace(/,/g, "")) * 100); run(() => addJournal({ date: j.date, memo: j.memo.trim(), lines: [{ account: j.dr, debitKobo: k }, { account: j.cr, creditKobo: k }] }), () => setJ({ ...j, memo: "", amount: "" })); }}>Add</Button>
        </div>
        {(data.journals ?? []).length ? <table className="mt-2 w-full text-xs"><tbody>{data.journals.slice(0, 30).map((m: any) => (
          <tr key={m.id} className="border-t"><td className="py-1.5">{m.entry_date}</td><td className="py-1.5">{m.memo}</td><td className="py-1.5 text-right">{naira((m.lines ?? []).reduce((s: number, l: any) => s + Number(l.debitKobo ?? 0), 0))}</td>
            <td className="py-1.5 text-right">{!m.reverses_id && <Button size="sm" variant="ghost" disabled={pending} onClick={() => confirm("Post a reversal of this journal?") && run(() => reverseJournal(m.id))}>Reverse</Button>}</td></tr>
        ))}</tbody></table> : null}
      </Card>
      <Card title="Your account codes">
        <p className="text-xs text-muted-foreground">Match RentCreeb’s accounts to the codes in your own chart of accounts. Leave blank to use ours.</p>
        <div className="grid gap-1 md:grid-cols-2">{accounts.map((a) => <MapRow key={a.key} a={a} onSave={(code) => run(() => mapAccount(a.key, code))} />)}</div>
      </Card>
    </div>
  );
}
function MapRow({ a, onSave }: { a: any; onSave: (code: string | null) => void }) {
  const [v, setV] = useState(a.mappedCode ?? "");
  return <div className="flex items-center justify-between gap-2 border-t py-1 text-xs"><span className="truncate">{a.name} <span className="text-muted-foreground">({a.code})</span></span>
    <input className="w-24 rounded-lg border px-2 py-1 text-xs" value={v} placeholder={a.code} maxLength={40} onChange={(e) => setV(e.target.value)} onBlur={() => v !== (a.mappedCode ?? "") && onSave(v.trim() || null)} /></div>;
}

// ───────── Import ─────────
export function ImportView({ data }: { data: any }) {
  const { run, pending, setAlert } = useRun();
  const [kind, setKind] = useState<string>(data.kinds?.[0]?.kind ?? "");
  const k = (data.kinds ?? []).find((x: any) => x.kind === kind);
  const targets: any[] = k?.needs === "property" ? data.properties : k?.needs === "project" ? data.projects : [];
  const [target, setTarget] = useState("");
  const tid = target || targets[0]?.id || "";
  const [file, setFile] = useState<File | null>(null); const [prev, setPrev] = useState<any>(null); const [all, setAll] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const form = () => { const f = new FormData(); f.append("kind", kind); f.append("file", file!); if (k?.needs === "property") f.append("propertyId", tid); if (k?.needs === "project") f.append("projectId", tid); return f; };
  const reset = () => { setFile(null); setPrev(null); if (fileRef.current) fileRef.current.value = ""; };
  useEffect(() => { if (!file) return; run(() => previewImport(form()), (r) => setPrev(r.data)); }, [file]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!k) return <Card><p className="text-xs text-muted-foreground">Imports are for landlords, managers, agents and developers.</p></Card>;
  const rows = prev ? (all ? prev.rows : prev.rows.filter((r: any) => r.errors.length || r.warnings.length)).slice(0, 300) : [];
  return (
    <div className="flex flex-col gap-4">
      <Card title="1. What are you importing?">
        <div className="flex flex-wrap gap-1">{data.kinds.map((x: any) => <Chip key={x.kind} on={kind === x.kind} onClick={() => { setKind(x.kind); setTarget(""); reset(); }}>{x.title}</Chip>)}</div>
        {k.needs && <><span className="text-xs text-muted-foreground">Into which {k.needs}?</span>
          {!targets.length ? <p className="text-xs text-amber-700">Add a {k.needs} first.</p> : <select className={cn(inputCls, "max-w-sm")} value={tid} onChange={(e) => { setTarget(e.target.value); reset(); }}>{targets.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>}</>}
        <p className="text-xs text-muted-foreground">Columns: {k.columns.map((c: any) => `${c.label}${c.required ? "*" : ""}`).join(", ")}. * required.</p>
        <div className="flex gap-2 text-xs"><a className="rounded-xl border px-3 py-1.5 hover:bg-slate-50" href={`/api/tools/download?path=imports/template/${kind}&format=xlsx`}>Excel template</a><a className="rounded-xl border px-3 py-1.5 hover:bg-slate-50" href={`/api/tools/download?path=imports/template/${kind}&format=csv`}>CSV template</a></div>
      </Card>
      <Card title="2. Upload your file">
        <p className="text-xs text-muted-foreground">CSV or Excel (.xlsx), up to {data.maxRows} rows and 5 MB. Nothing is saved until you confirm.</p>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={!!k.needs && !tid} className="text-xs"
          onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f && f.size > 5 * 1024 * 1024) { setAlert("That file is larger than 5 MB", "error"); return; } setPrev(null); setFile(f); }} />
      </Card>
      {prev && <Card title="3. Check and import">
        <p className="text-xs"><b>{prev.total}</b> rows · <span className="text-emerald-700">{prev.valid} ready</span> · <span className={prev.invalid ? "text-red-600" : ""}>{prev.invalid} with errors</span>{prev.ignored?.length ? ` · ignored columns: ${prev.ignored.join(", ")}` : ""}</p>
        <div className="flex gap-1"><Chip on={!all} onClick={() => setAll(false)}>Problems</Chip><Chip on={all} onClick={() => setAll(true)}>All rows</Chip></div>
        <div className="max-h-96 overflow-auto rounded-xl border">
          <table className="w-full text-[11px]"><thead className="sticky top-0 bg-slate-50"><tr><th className="p-1.5 text-left">Row</th>{prev.columns.filter((c: any) => c.found).map((c: any) => <th key={c.key} className="p-1.5 text-left">{c.label}</th>)}<th className="p-1.5 text-left">Check</th></tr></thead>
            <tbody>{rows.map((r: any) => <tr key={r.row} className={cn("border-t align-top", r.errors.length && "bg-red-50")}><td className="p-1.5">{r.row}</td>
              {prev.columns.filter((c: any) => c.found).map((c: any) => <td key={c.key} className="p-1.5">{r.data[c.key] == null ? "" : String(r.data[c.key])}</td>)}
              <td className="p-1.5">{r.errors.map((e: string, i: number) => <div key={i} className="text-red-700">{e}</div>)}{r.warnings.map((e: string, i: number) => <div key={"w" + i} className="text-amber-700">{e}</div>)}{!r.errors.length && !r.warnings.length ? "OK" : null}</td></tr>)}</tbody></table>
          {!rows.length && <p className="p-3 text-xs text-muted-foreground">No problems found.</p>}
        </div>
        <p className="text-[11px] text-muted-foreground">Money columns are in naira; they are stored exactly. Rows with errors are skipped. Imported tenants aren’t messaged; invite them from Tenants.</p>
        <div><Button size="sm" disabled={pending || !prev.valid} onClick={() => run(() => commitImport(form()), (r) => { setAlert(`Imported ${r.data.created}${r.data.skipped ? `, skipped ${r.data.skipped}` : ""}`, "success"); reset(); })}>Import {prev.valid} row{prev.valid === 1 ? "" : "s"}</Button></div>
      </Card>}
      <Card title="Recent imports">
        {!(data.jobs ?? []).length ? <p className="text-xs text-muted-foreground">None yet.</p> : <table className="w-full text-xs"><tbody>{data.jobs.map((j: any) => (
          <tr key={j.id} className="border-t"><td className="py-1.5">{j.kind}</td><td className="py-1.5">{j.file_name}</td><td className="py-1.5">{j.created_rows} added{j.skipped_rows ? `, ${j.skipped_rows} skipped` : ""}</td><td className="py-1.5"><Pill s={j.status} tone={j.status === "undone" ? undefined : "ok"} /></td>
            <td className="py-1.5 text-right">{j.canUndo && <Button size="sm" variant="ghost" disabled={pending} onClick={() => confirm("Undo this import? Everything it added is removed.") && run(() => undoImport(j.id))}>Undo</Button>}</td></tr>
        ))}</tbody></table>}
        <p className="text-[11px] text-muted-foreground">You can undo an import for {data.undoHours} hours, unless rent was recorded or units were sold since.</p>
      </Card>
    </div>
  );
}

// ───────── Work assistant ─────────
type Msg = { role: "user" | "assistant"; content: string; proposals?: any[] };
export function AssistantView({ status }: { status: { enabled: boolean; starters: string[]; dailyLimit: number } }) {
  const { setAlert } = useAlert(); const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(""); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);
  if (!status.enabled) return <Card><p className="text-xs text-muted-foreground">The work assistant isn’t switched on yet.</p></Card>;
  const ask = async (q: string) => {
    const t = q.trim(); if (!t || busy) return;
    const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: "user", content: t }]); setText(""); setBusy(true);
    const r = await askAssistant(t, history);
    setMsgs((m) => [...m, r.success ? { role: "assistant", content: r.data.text, proposals: r.data.proposals } : { role: "assistant", content: r.message }]); setBusy(false);
  };
  const decide = async (p: any, yes: boolean) => {
    const r = await decideSuggestion(p.id, yes);
    if (!r.success) return setAlert(r.message, "error");
    setMsgs((m) => m.map((x) => ({ ...x, proposals: x.proposals?.map((y) => (y.id === p.id ? { ...y, state: yes ? "done" : "dismissed" } : y)) })));
    if (yes && r.data?.kind === "draft_campaign") router.push("/dashboard/tools/campaigns");
    else if (yes) setAlert("Done", "success");
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">Ask about your rent, leads, sales, jobs or books, or ask for a draft. It can suggest actions, but nothing happens until you click Confirm. It never moves money, signs, approves or changes prices. Up to {status.dailyLimit} questions a day.</p>
      <div className="flex min-h-80 flex-col gap-2 rounded-2xl border bg-slate-50 p-3">
        {!msgs.length && <div className="flex flex-wrap gap-2">{status.starters.map((q) => <button key={q} onClick={() => ask(q)} className="rounded-xl border bg-white px-3 py-2 text-left text-xs hover:border-primary">{q}</button>)}</div>}
        {msgs.map((m, i) => (
          <div key={i} className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-xs", m.role === "user" ? "self-end bg-primary text-white" : "self-start border bg-white text-slate-800")}>
            {m.content}
            {(m.proposals ?? []).map((p: any) => (
              <div key={p.id} className="mt-2 flex flex-col gap-1 rounded-xl border border-primary/40 bg-sky-50 p-2">
                <span className="font-medium">{p.summary}</span>
                {p.state ? <span className="text-muted-foreground">{p.state === "done" ? "Done" : "Dismissed"}</span> : <div className="flex gap-2"><Button size="sm" onClick={() => decide(p, true)}>Confirm</Button><Button size="sm" variant="ghost" onClick={() => decide(p, false)}>Dismiss</Button></div>}
              </div>
            ))}
          </div>
        ))}
        {busy && <span className="text-[11px] text-muted-foreground">Thinking…</span>}
        <div ref={end} />
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <input className={inputCls} placeholder="Ask or request a draft" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
        <Button size="sm" type="submit" disabled={busy || !text.trim()}>Send</Button>
      </form>
    </div>
  );
}

// ───────── Opt-out (public) ─────────
export function OptoutView({ t, sender, channel }: { t: string; sender: string; channel: string }) {
  const [done, setDone] = useState<string | null>(null); const [pending, start] = useTransition(); const [err, setErr] = useState<string | null>(null);
  const go = (everyone: boolean) => start(async () => { const r = await optOut(t, everyone); if (r.success) setDone(r.data.message); else setErr(r.message); });
  if (done) return <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{done}</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-700">Stop {channel === "sms" ? "text messages" : "emails"} from <b>{sender}</b> sent through RentCreeb?</p>
      <div className="flex flex-wrap gap-2"><Button disabled={pending} onClick={() => go(false)}>Stop messages from {sender}</Button><Button variant="outline" disabled={pending} onClick={() => go(true)}>Stop from everyone on RentCreeb</Button></div>
      <p className="text-xs text-muted-foreground">Account messages about your own rent, bookings or payments still reach you in the app. {err && <span className="text-red-600">{err}</span>}</p>
      <Link href="/" className="text-xs text-primary">RentCreeb home</Link>
    </div>
  );
}
