"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import yup from "yup";
import { Briefcase, Check, CheckCircle2, Construction, Copy, House, Key, Share2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import useAlert from "@/hooks/useAlert";
import { joinWaitlist } from "@/actions/waitlist";
import { cn } from "@/lib/utils";
import AddressAutocomplete from "../Autocomplete/AddressAutocomplete";
import { waitListFormSchema } from "./formSchema";
import { track } from "@/lib/track";

/** Who people are (saved as `iAm` on the waitlist contact; the admin groups by it). */
const ROLES = [
  { value: "tenant", label: "Tenant", icon: Key },
  { value: "landlord", label: "Landlord", icon: House },
  { value: "agent / estate manager", label: "Agent / estate manager", icon: Briefcase },
  { value: "artisan / service provider", label: "Artisan / service provider", icon: Wrench },
  { value: "property developer", label: "Property developer", icon: Construction },
];

/** What they want from RentCreeb (saved as `interest`). */
const INTERESTS = [
  "verified landlords & tenants",
  "digital rental agreements",
  "property management systems",
  "maintenance request & tracking",
  "verified artisan networks",
  "rent savings - RentKeepa",
];

type Values = yup.InferType<typeof waitListFormSchema>;

export default function WaitListForm() {
  const form = useForm<Values>({ resolver: yupResolver(waitListFormSchema), defaultValues: { interest: [] } });
  const [location, setLocation] = useState<any>({});
  const [joined, setJoined] = useState<string | null>(null);
  const { setAlert } = useAlert();

  useEffect(() => {
    form.setValue("state", location?.state || "");
    form.setValue("lga", location?.lga || "");
    form.setValue("city", location?.ward || "");
  }, [location, form]);

  async function onSubmit(data: Values) {
    const res = await joinWaitlist(data);
    if (!res.success) {
      setAlert(res.message || "Could not join the waitlist. Please try again.", /already/i.test(res.message ?? "") ? "info" : "error");
      return;
    }
    track("waitlist_join", { label: String((data as { iAm?: string }).iAm ?? "") });
    setJoined(data.name.split(/\s+/)[0] || "there");
  }

  if (joined) return <Joined name={joined} />;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex w-full flex-col gap-6 rounded-2xl border bg-white p-5 md:p-8" noValidate>
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold text-slate-800">Secure your spot</h2>
          <p className="text-xs text-muted-foreground">Takes about a minute. We’ll contact you directly when onboarding opens.</p>
        </div>

        <FormField control={form.control} name="iAm" render={({ field }) => (
          <FormItem className="w-full">
            <FormLabel className="text-xs">I am a… <span className="text-red-500">*</span></FormLabel>
            <FormControl>
              <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {ROLES.map(({ value, label, icon: Icon }) => {
                  const on = field.value === value;
                  return (
                    <button key={value} type="button" role="radio" aria-checked={on} onClick={() => field.onChange(value)}
                      className={cn("flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-colors", on ? "border-primary bg-primary text-white" : "bg-white text-slate-700 hover:border-primary hover:bg-primary/5")}>
                      <Icon className="size-5" />
                      <span className="text-[11px] font-medium leading-tight">{label}</span>
                    </button>
                  );
                })}
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <div className="grid w-full gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel className="text-xs">Full name <span className="text-red-500">*</span></FormLabel>
              <FormControl><Input autoComplete="name" placeholder="Adaeze Okonkwo" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel className="text-xs">Email address <span className="text-red-500">*</span></FormLabel>
              <FormControl><Input type="email" autoComplete="email" placeholder="you@example.com" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem><FormLabel className="text-xs">Phone number <span className="text-red-500">*</span></FormLabel>
              <FormControl><Input type="tel" autoComplete="tel" placeholder="0812 345 6789" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-slate-800">City / location</span>
            <AddressAutocomplete setLocation={setLocation} />
          </div>
        </div>

        <FormField control={form.control} name="interest" render={({ field }) => {
          const value: string[] = field.value || [];
          return (
            <FormItem className="w-full">
              <FormLabel className="text-xs">What are you most interested in? <span className="text-red-500">*</span></FormLabel>
              <FormControl>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((i) => {
                    const on = value.includes(i);
                    return (
                      <button key={i} type="button" aria-pressed={on} onClick={() => field.onChange(on ? value.filter((v) => v !== i) : [...value, i])}
                        className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium capitalize transition-colors", on ? "border-primary bg-primary/10 text-primary" : "bg-white text-slate-700 hover:border-primary")}>
                        {on && <Check className="size-3" />}{i.replace(" - ", " · ")}
                      </button>
                    );
                  })}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          );
        }} />

        <FormField control={form.control} name="message" render={({ field }) => (
          <FormItem className="w-full"><FormLabel className="text-xs">Anything you’d like us to know? <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
            <FormControl><Textarea rows={3} placeholder="Tell us about your property, your rental needs or the services you offer." {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        <div className="flex w-full flex-col gap-2">
          <Button type="submit" className="h-11 w-full text-xs" loading={form.formState.isSubmitting}>Join the waitlist</Button>
          <p className="text-center text-[11px] text-muted-foreground">
            We’ll only use your details to contact you about RentCreeb. See our <Link href="/privacy" className="text-primary underline underline-offset-2">Privacy Policy</Link>.
          </p>
        </div>
      </form>
    </Form>
  );
}

/** Shown after joining: what happens next, and a link to share. */
function Joined({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/waitlist` : "https://www.rentcreeb.com/waitlist";
  const text = "I just joined the RentCreeb waitlist: verified homes, safe rent payments, RentKeepa savings and reliable repairs in one place. Join here:";
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ } };
  return (
    <div className="flex w-full flex-col items-center gap-5 rounded-2xl border bg-white p-6 text-center md:p-10">
      <span className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="size-7" /></span>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-800">You’re on the list, {name}! 🎉</h2>
        <p className="text-xs text-muted-foreground">Check your inbox for a welcome email (and your spam folder, just in case).</p>
      </div>
      <ol className="flex w-full max-w-md flex-col gap-3 text-left">
        {[
          ["We review your sign-up", "So we can invite you with the right tools for you."],
          ["You get early access", "We email you as soon as onboarding opens in your area."],
          ["You help shape RentCreeb", "Early members get to share feedback before public launch."],
        ].map(([t, d], i) => (
          <li key={t} className="flex gap-3 rounded-xl bg-slate-50 p-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">{i + 1}</span>
            <span><span className="block text-xs font-semibold text-slate-800">{t}</span><span className="text-[11px] text-muted-foreground">{d}</span></span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap justify-center gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" className="h-10 text-xs"><Share2 className="mr-1 size-3.5" /> Share on WhatsApp</Button>
        </a>
        <Button variant="outline" className="h-10 text-xs" onClick={copy}>{copied ? <><Check className="mr-1 size-3.5" /> Copied</> : <><Copy className="mr-1 size-3.5" /> Copy link</>}</Button>
        <Link href="/"><Button variant="ghost" className="h-10 text-xs">Back to home</Button></Link>
      </div>
    </div>
  );
}
