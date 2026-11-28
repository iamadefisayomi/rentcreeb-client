"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FileText, Image as ImageIcon, Paperclip, Send, Smile, X } from "lucide-react";
import EmojiPicker from "emoji-picker-react";
import { debounce } from "lodash-es";
import { Button } from "@/components/ui/button";

const MAX = 25 * 1024 * 1024;
const FILE_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*,video/mp4,video/quicktime";
const fmtSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/**
 * Message box: text, emoji, and a photo or file (with an optional caption). Files can also be pasted or dropped.
 * `onSend(file)` sends the text, or the file with the text as its caption.
 */
const MessageInput = ({ onSend, text, setText, onTyping, onError }: {
  onSend: (file?: File | null) => void; text: string; setText: any; onTyping: () => void; onError?: (msg: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file?.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = (f?: File | null) => {
    if (!f) return;
    if (f.size > MAX) return onError?.("Files must be 25MB or smaller.");
    setFile(f);
    if (photoInput.current) photoInput.current.value = "";
    if (fileInput.current) fileInput.current.value = "";
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !text.trim()) return;
    onSend(file);
    setFile(null);
  };
  const debouncedTyping = useMemo(() => debounce(onTyping, 300), [onTyping]);

  return (
    <form onSubmit={handleSubmit}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
      className={"flex w-full flex-col gap-2 rounded-br-[4px] bg-slate-100 p-3 " + (dragging ? "ring-2 ring-inset ring-primary" : "")}>
      {file && (
        <div className="flex items-center gap-3 rounded-xl bg-white p-2 pr-3">
          {preview
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={preview} alt="" className="size-12 rounded-lg object-cover" />
            : <span className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="size-5" /></span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] font-medium text-slate-800">{file.name}</span>
            <span className="block text-[10px] text-muted-foreground">{fmtSize(file.size)} · add a caption below (optional)</span>
          </span>
          <button type="button" aria-label="Remove attachment" onClick={() => setFile(null)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"><X className="size-4" /></button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild className="hidden md:flex">
            <button type="button" aria-label="Emoji" className="rounded-full p-2 text-gray-600 hover:bg-white"><Smile className="size-4" /></button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0"><EmojiPicker open={open} onEmojiClick={(e) => setText((prev: string) => prev + e.emoji)} /></PopoverContent>
        </Popover>
        <button type="button" aria-label="Send a photo" onClick={() => photoInput.current?.click()} className="rounded-full p-2 text-gray-600 hover:bg-white"><ImageIcon className="size-4" /></button>
        <button type="button" aria-label="Send a file" onClick={() => fileInput.current?.click()} className="rounded-full p-2 text-gray-600 hover:bg-white"><Paperclip className="size-4" /></button>
        <input ref={photoInput} type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        <input ref={fileInput} type="file" accept={FILE_ACCEPT} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />

        <input value={text} maxLength={4000}
          onChange={(e) => { setText(e.target.value); debouncedTyping(); }}
          onPaste={(e) => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); pick(f); } }}
          placeholder={file ? "Add a caption…" : "Type a message…"}
          className="h-11 min-w-0 flex-1 rounded-3xl bg-background px-4 text-[11px] outline-none focus:ring-2 focus:ring-primary/30" />
        <Button size="icon" className="aspect-square shrink-0 rounded-full" type="submit" disabled={!file && !text.trim()} aria-label="Send"><Send className="size-4" /></Button>
      </div>
    </form>
  );
};

export default MessageInput;
