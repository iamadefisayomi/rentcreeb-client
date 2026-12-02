"use client";

import { useRef, useState, useTransition } from "react";
import dayjs from "dayjs";
import { Eye, FileText, FolderLock, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { deleteDocument, openDocument, uploadDocument, type DocumentCategory, type UserDocument } from "@/actions/documents";
import { requestBusinessVerification, type TrustLevel } from "@/actions/trust";

/** Business documents first; personal ones stay available (they are the same "My Documents" as in the app). */
export const DOC_TYPES: [DocumentCategory, string][] = [
  ["cac", "CAC certificate"], ["license", "Agent licence"], ["agreement", "Agreement template"], ["lease", "Tenancy agreement"],
  ["certificate", "Other certificate"], ["id", "ID document"], ["letter", "Letter / notice"], ["other", "Other"],
];
const label = (c: string) => DOC_TYPES.find(([k]) => k === c)?.[1] ?? "Document";
const size = (b: number | null) => (b == null ? "" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

export default function BusinessDocuments({ initial, business }: { initial: UserDocument[]; business?: TrustLevel | null }) {
  // Business verification (migration 048): verified, under review, or ask for it once a CAC / licence is uploaded.
  const [bizState, setBizState] = useState<"verified" | "submitted" | "none">(business?.achieved ? "verified" : /under review/i.test(business?.detail ?? "") ? "submitted" : "none");
  const [asking, startAsk] = useTransition();
  const askReview = () => startAsk(async () => {
    const r = await requestBusinessVerification();
    setAlert(r.message, r.success ? "success" : "error");
    if (r.success) setBizState("submitted");
  });
  const { setAlert } = useAlert();
  const [docs, setDocs] = useState(initial);
  const [category, setCategory] = useState<DocumentCategory>("cac");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filter, setFilter] = useState<DocumentCategory | "all">("all");
  const [uploading, startUpload] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const upload = () => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file); fd.append("category", category); fd.append("title", title || `${label(category)}`);
    startUpload(async () => {
      const r = await uploadDocument(fd);
      setAlert(r.message, r.success ? "success" : "error");
      if (r.success) { setDocs((d) => [r.data, ...d]); setFile(null); setTitle(""); if (input.current) input.current.value = ""; }
    });
  };
  const open = async (d: UserDocument) => {
    setBusyId(d.id);
    const r = await openDocument(d.id);
    setBusyId(null);
    if (!r.success) return setAlert(r.message, "error");
    window.open(r.url, "_blank", "noopener,noreferrer");
  };
  const remove = async (d: UserDocument) => {
    if (!window.confirm(`Delete “${d.title}”? This cannot be undone.`)) return;
    setBusyId(d.id);
    const r = await deleteDocument(d.id);
    setBusyId(null);
    setAlert(r.message, r.success ? "success" : "error");
    if (r.success) setDocs((x) => x.filter((y) => y.id !== d.id));
  };

  const shown = docs.filter((d) => filter === "all" || d.category === filter);
  const present = new Set(docs.map((d) => d.category));

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><FolderLock className="size-4 text-primary" /> Business documents</h2>
        <div className={cn("flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 text-[11px]", bizState === "verified" ? "bg-emerald-50 text-emerald-800" : "bg-primary/5 text-slate-700")}>
          <span>{bizState === "verified" ? `Business verified ✓ ${business?.detail ? "· " + business.detail : ""}` : bizState === "submitted" ? "Your business documents are being reviewed by RentCreeb." : "Upload your CAC certificate or licence, then ask RentCreeb for the “Business verified” badge."}</span>
          {bizState === "none" && <Button className="h-8 text-[11px]" loading={asking} onClick={askReview}>Request review</Button>}
        </div>
        <p className="text-[11px] text-muted-foreground">Keep your CAC certificate, licence, agreement templates and other papers in one place. Documents are private: only you can open them, and they also appear in My Documents in the app.</p>
      </div>

      {/* Upload */}
      <div className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4">
        <div className="flex flex-wrap gap-1.5">
          {DOC_TYPES.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setCategory(k)} aria-pressed={category === k}
              className={cn("rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors", category === k ? "border-primary bg-primary text-white" : "bg-white text-slate-600 hover:border-primary")}>{l}</button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="flex h-11 cursor-pointer items-center gap-2 truncate rounded-xl border-2 border-dashed border-slate-200 bg-white px-3 text-xs text-slate-600 hover:border-primary">
            <Upload className="size-4 shrink-0 text-primary" /><span className="truncate">{file ? file.name : "Choose a PDF, Word file or photo (max 15MB)"}</span>
            <input ref={input} type="file" className="sr-only" accept=".pdf,.doc,.docx,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={`Name (e.g. ${label(category)} 2026)`}
            className="h-11 rounded-xl border-2 border-slate-100 bg-white px-3 text-xs outline-none placeholder:text-slate-400 focus:border-primary" />
          <Button className="h-11 text-xs" disabled={!file} loading={uploading} onClick={upload}>Upload</Button>
        </div>
      </div>

      {/* List */}
      {docs.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setFilter("all")} className={cn("rounded-full px-2.5 py-1 text-[10px] font-medium", filter === "all" ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600")}>All ({docs.length})</button>
          {DOC_TYPES.filter(([k]) => present.has(k)).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} className={cn("rounded-full px-2.5 py-1 text-[10px] font-medium", filter === k ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600")}>{l} ({docs.filter((d) => d.category === k).length})</button>
          ))}
        </div>
      )}
      {shown.length ? (
        <ul className="divide-y rounded-xl border">
          {shown.map((d) => (
            <li key={d.id} className="flex items-center gap-3 p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">{d.mime_type?.startsWith("image/") ? <ImageIcon className="size-4" /> : <FileText className="size-4" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-slate-800">{d.title}</span>
                <span className="block text-[10px] text-muted-foreground">{label(d.category)} · {dayjs(d.created_at).format("D MMM YYYY")}{d.size_bytes ? ` · ${size(d.size_bytes)}` : ""}</span>
              </span>
              <Button variant="ghost" className="h-8 text-[11px]" disabled={busyId === d.id} onClick={() => open(d)}>{busyId === d.id ? <Loader2 className="size-3.5 animate-spin" /> : <><Eye className="mr-1 size-3.5" />View</>}</Button>
              <button type="button" onClick={() => remove(d)} disabled={busyId === d.id} aria-label={`Delete ${d.title}`} className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-xl border border-dashed p-5 text-center text-[11px] text-muted-foreground">{docs.length ? "No documents of this type." : "No documents yet. Start with your CAC certificate or licence."}</p>}
    </section>
  );
}
