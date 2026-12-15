"use client";

import { useState } from "react";
import { BadgeCheck, Bell, FileSearch, LogIn } from "lucide-react";
import { authClient } from "@/auth-client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * Applying needs a RentCreeb account, so applicants can follow every application from their account and we know who
 * they are. Shown instead of the form to signed-out visitors: one Google button in a small modal, which brings them
 * straight back to the form (new and existing accounts alike).
 */
export default function SignInToApply({ roleTitle }: { roleTitle?: string }) {
  const [open, setOpen] = useState(false);
  const [going, setGoing] = useState(false);
  const google = () => {
    setGoing(true);
    const back = `${window.location.pathname}#apply`;
    void authClient.signIn.social({ provider: "google", callbackURL: back, newUserCallbackURL: back });
  };
  return (
    <div className="flex flex-col gap-4 rounded-2xl border bg-white p-5 md:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-slate-800">{roleTitle ? "Apply for this role" : "Send a general application"}</h2>
        <p className="text-xs text-muted-foreground">Sign in with Google to apply. It takes a few seconds, and then about 3 minutes to apply.</p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {([[FileSearch, "Track every application", "See where you are in the process"], [Bell, "Hear from us first", "Messages, interviews and offers in one place"], [BadgeCheck, "Apply faster", "Your name and email are filled in"]] as const).map(([Icon, t, s]) => (
          <li key={t} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3"><Icon className="mt-0.5 size-4 shrink-0 text-primary" /><span><span className="block text-xs font-medium text-slate-800">{t}</span><span className="text-[11px] text-muted-foreground">{s}</span></span></li>
        ))}
      </ul>
      <Button className="h-11 self-start px-6 text-xs" onClick={() => setOpen(true)}><LogIn className="mr-1.5 size-4" /> Apply now</Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Sign in to apply</DialogTitle>
            <DialogDescription className="text-xs">
              {roleTitle ? <>Continue with Google to apply for <b>{roleTitle}</b>.</> : "Continue with Google to send your application."} You can follow your application from your RentCreeb account.
            </DialogDescription>
          </DialogHeader>
          <Button type="button" variant="outline" onClick={google} loading={going} className="flex h-11 w-full items-center justify-center gap-2 text-xs text-slate-700">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://cdn1.iconfinder.com/data/icons/google-s-logo/150/Google_Icons-09-512.png" alt="" className="aspect-square w-5 object-contain" />
            Continue with Google
          </Button>
          <p className="text-center text-[10px] leading-relaxed text-muted-foreground">
            New to RentCreeb? This creates your free account. By continuing you agree to our <a href="/terms" className="underline">Terms</a> and <a href="/privacy" className="underline">Privacy Policy</a>.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
