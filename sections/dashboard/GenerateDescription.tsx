"use client";

import { useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { generatePropertyDescription } from "@/actions/ai";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";

/**
 * "Write with AI": drafts a listing description from the property's details (and any notes typed in), shows it, and
 * lets the lister use it or try again. Failures show one plain message; usage limits are never shown.
 */
export default function GenerateDescription({ description, property, className, setDescription }: {
  description: string; property?: Record<string, unknown>; className?: string; setDescription?: (text: string) => void;
}) {
  const { setAlert } = useAlert();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    const r = await generatePropertyDescription({ description: [description, notes].map((x) => x?.trim()).filter(Boolean).join("\n\n"), property });
    setLoading(false);
    if (!r.success) return setAlert(r.message, "error");
    setDraft(r.data);
  };
  const use = () => { setDescription?.(draft); setOpen(false); setDraft(""); setNotes(""); };

  return (
    <AlertDialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setDraft(""); }}>
      <AlertDialogTrigger asChild className={className}>
        <Button type="button" variant="outline" className="h-9 gap-1.5 text-[11px]"><Sparkles className="size-3.5 text-primary" />Write with AI</Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" />Write the description with AI</AlertDialogTitle>
          <AlertDialogDescription className="text-[11px]">
            We use the details you&apos;ve entered (type, rooms, location, amenities, price). Add anything else worth mentioning below. Always check the result before publishing.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {draft ? (
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={10} disabled={loading}
            className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed outline-none focus:border-primary" aria-label="AI description (you can edit it)" />
        ) : (
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={1500} disabled={loading}
            placeholder="Optional: e.g. newly painted, prepaid meter, close to the expressway, suits a small family"
            className="w-full rounded-xl border-2 border-slate-100 p-3 text-xs outline-none placeholder:text-slate-400 focus:border-primary" aria-label="Extra notes for the AI" />
        )}

        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-10 text-[11px]">Cancel</AlertDialogCancel>
          {draft ? (
            <>
              <Button type="button" variant="outline" className="h-10 gap-1.5 text-[11px]" onClick={generate} disabled={loading} loading={loading}><RefreshCw className={cn("size-3.5", loading && "hidden")} />Try again</Button>
              <Button type="button" className="h-10 text-[11px]" onClick={use} disabled={loading}>Use this description</Button>
            </>
          ) : (
            <Button type="button" className="h-10 text-[11px]" onClick={generate} disabled={loading} loading={loading}>{loading ? "Writing…" : "Write description"}</Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
