"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, Building2, Check, Hammer, Home, KeyRound, LayoutGrid, TrendingUp } from "lucide-react";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { LabelSeparator } from "@/components/ui/separator";
import Routes from "@/Routes";
import SignupForm from "@/sections/auth/SignupForm";
import { SocialAuth } from "@/sections/auth/SocialAuth";
import { cn } from "@/lib/utils";

/** The same roles, words and order as the app's "Choose your role" screen. */
const SIGNUP_ROLES = [
  { key: "tenant", title: "Tenant", body: "Find & rent your perfect home", icon: Home },
  { key: "landlord", title: "Landlord", body: "List & manage your properties", icon: KeyRound },
  { key: "estate_manager", title: "Estate Manager", body: "Oversee multiple properties", icon: LayoutGrid },
  { key: "artisan", title: "Artisan", body: "Offer home repair services", icon: Hammer },
  { key: "agent", title: "Agent", body: "List homes & host inspections", icon: Briefcase },
  { key: "developer", title: "Developer", body: "Sell off-plan & new projects", icon: Building2 },
  { key: "investor", title: "Investor", body: "Buy units & grow a portfolio", icon: TrendingUp },
] as const;
type RoleKey = (typeof SIGNUP_ROLES)[number]["key"];

/** Create account: 1) choose your role, 2) your details (email + password, or Google). */
export default function Signup() {
  const router = useRouter();
  const [role, setRole] = useState<RoleKey | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const chosen = SIGNUP_ROLES.find((r) => r.key === role);

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center bg-slate-50 px-3">
      <header className="sticky top-0 z-10 mx-auto flex w-full max-w-7xl items-center justify-between bg-slate-50 py-5 md:grid md:grid-cols-3">
        <Button onClick={() => (step === 2 ? setStep(1) : router.back())} size="icon" variant="outline" className="bg-slate-50" aria-label="Back">
          <ArrowLeft className="w-4 text-primary" />
        </Button>
        <span className="md:flex md:justify-center"><Logo /></span>
        <span className="hidden md:block" />
      </header>

      <main className="flex w-full max-w-xl flex-grow items-center justify-center py-8">
        <div className="flex w-full flex-col gap-6 rounded-2xl border bg-white p-6 md:p-8">
          {/* Progress */}
          <div className="flex items-center gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={2} aria-valuenow={step} aria-label={`Step ${step} of 2`}>
            {[1, 2].map((n) => <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= step ? "bg-primary" : "bg-slate-100")} />)}
          </div>

          {step === 1 ? (
            <>
              <div className="flex flex-col gap-1 text-center">
                <h1 className="text-2xl font-semibold text-slate-800">Join RentCreeb</h1>
                <p className="text-xs text-muted-foreground">How will you use RentCreeb? You can do more later. One account works on the website and the app.</p>
              </div>
              <div role="radiogroup" aria-label="Choose your role" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SIGNUP_ROLES.map(({ key, title, body, icon: Icon }) => {
                  const on = role === key;
                  return (
                    <button key={key} type="button" role="radio" aria-checked={on} onClick={() => setRole(key)} onDoubleClick={() => { setRole(key); setStep(2); }}
                      className={cn("flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-colors", on ? "border-primary bg-primary/5" : "border-slate-100 hover:border-slate-200",
                        key === "investor" && "sm:col-span-2")}>
                      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", on ? "bg-primary text-white" : "bg-primary/10 text-primary")}><Icon className="size-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-800">{title}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{body}</span>
                      </span>
                      <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-primary bg-primary text-white" : "border-slate-200")}>{on && <Check className="size-3" />}</span>
                    </button>
                  );
                })}
              </div>
              <Button className="h-11 text-xs" disabled={!role} onClick={() => setStep(2)}>
                {chosen ? `Continue as ${chosen.title}` : "Choose a role to continue"}
              </Button>
            </>
          ) : (
            <>
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl font-semibold text-slate-800">Create your account</h1>
                {chosen && (
                  <button type="button" onClick={() => setStep(1)} className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary hover:bg-primary/15">
                    <chosen.icon className="size-3.5" />Signing up as {chosen.title} · Change
                  </button>
                )}
              </div>
              <SocialAuth role={role ?? undefined} label="Sign up" />
              <LabelSeparator label="or with email" className="bg-white text-[10px] font-medium text-muted-foreground" />
              <SignupForm role={role ?? "tenant"} roleTitle={chosen?.title ?? "Tenant"} />
              <p className="text-center text-[11px] text-muted-foreground">
                By creating an account you agree to our <Link className="text-primary underline" href={Routes.terms}>Terms</Link> and <Link className="text-primary underline" href={Routes.privacy}>Privacy Policy</Link>.
              </p>
            </>
          )}

          <p className="text-center text-[11px] text-muted-foreground">Already have an account? <Link className="font-semibold text-primary" href={Routes.login}>Sign in</Link></p>
        </div>
      </main>
    </div>
  );
}
