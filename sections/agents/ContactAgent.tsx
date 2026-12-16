"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare, Phone, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { messageAgent } from "@/actions/chat";
import { track } from "@/lib/track";

/**
 * Contact an agent on RentCreeb only: a chat (website and app) or a call (from that chat in the RentCreeb app).
 * Profiles never show phone numbers or emails, so every conversation stays protected and on record.
 */
export default function ContactAgent({ agentId, name }: { agentId: string; name: string }) {
  const first = name.split(" ")[0] || "the agent";
  const router = useRouter();
  const [open, setOpen] = useState<"message" | "call" | null>(null);
  const [text, setText] = useState(`Hi ${first}, I found your profile on RentCreeb and I'm looking for a property. Are you available to help?`);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const send = () => start(async () => {
    setError(null);
    const r = await messageAgent(agentId, text);
    if (r.success) { track("enquiry_sent", { label: "agent" }); router.push(`/messages/${r.chatId}`); return; }
    if (r.signIn) { router.push("/signin"); return; }
    setError(r.message);
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Button className="h-10 text-xs" onClick={() => setOpen("message")}><MessageSquare className="mr-1.5 size-4" /> Message</Button>
        <Button variant="outline" className="h-10 text-xs" onClick={() => setOpen("call")}><Phone className="mr-1.5 size-4" /> Call</Button>
      </div>
      <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground"><ShieldCheck className="mt-px size-3 shrink-0 text-emerald-600" /> Talk to {first} only through RentCreeb chat and calls. Never pay or share your details outside RentCreeb.</p>

      <Dialog open={open === "message"} onOpenChange={(o) => setOpen(o ? "message" : null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Message {name}</DialogTitle>
            <DialogDescription className="text-xs">Your chat stays on RentCreeb, on the website and in the app. Phone numbers are removed from messages.</DialogDescription>
          </DialogHeader>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={4000} className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs outline-none focus:border-primary" />
          {error && <p className="text-[11px] text-red-600">{error}</p>}
          <Button className="h-10 text-xs" loading={pending} disabled={text.trim().length < 2} onClick={send}>Send message</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "call"} onOpenChange={(o) => setOpen(o ? "call" : null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Call {first} on RentCreeb</DialogTitle>
            <DialogDescription className="text-xs">Voice and video calls happen in the RentCreeb app, so your number stays private. Send {first} a message first, then open the chat in the app and tap the call button.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Button className="h-10 text-xs" onClick={() => setOpen("message")}><MessageSquare className="mr-1.5 size-4" /> Send a message first</Button>
            <Link href="/mobile-app" className="flex h-10 items-center justify-center gap-1.5 rounded-md border text-xs font-medium text-slate-700 hover:bg-slate-50"><Smartphone className="size-4" /> Get the RentCreeb app</Link>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
