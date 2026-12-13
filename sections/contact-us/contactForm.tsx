"use client"

import { yupResolver } from "@hookform/resolvers/yup"
import { useForm } from "react-hook-form"
import type * as yup from "yup"
import { CheckCircle2, Send } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { contactFormSchema, CONTACT_TOPICS } from "./formSchema"
import useAlert from "@/hooks/useAlert"
import { submitContactForm } from "@/actions/contact"
import { track } from "@/lib/track"
import { useAuth } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"

type Values = yup.InferType<typeof contactFormSchema>

/** Contact form: the backend emails it to the team inbox and sends the visitor a receipt. */
export default function ContactUsForm({ className }: { className?: string }) {
  const { user } = useAuth()
  const [sent, setSent] = useState<string | null>(null)
  const form = useForm<Values>({
    resolver: yupResolver(contactFormSchema),
    values: { name: user?.name ?? "", email: user?.email ?? "", topic: CONTACT_TOPICS[0], message: "", phone: "", desiredDate: "", desiredTime: "" },
    resetOptions: { keepDirtyValues: true },
  })
  const { setAlert } = useAlert()

  async function onSubmit(data: Values) {
    const { email, message, name, topic, phone, desiredDate, desiredTime } = data
    const res = await submitContactForm({
      name, email, message, phone: phone || undefined, subject: `${topic}: message from ${name}`,
      desiredDate: desiredDate || undefined, desiredTime: desiredTime || undefined,
    })
    if (!res.success) return setAlert(res.message, "error")
    track("contact_submit", { label: topic })
    setSent(email)
    form.reset({ name, email, topic: CONTACT_TOPICS[0], message: "", phone: "", desiredDate: "", desiredTime: "" })
  }

  if (sent) {
    return (
      <div role="status" className={cn("flex flex-col items-center justify-center gap-3 rounded-3xl border bg-white p-8 text-center shadow-xl shadow-slate-900/5 md:p-10", className)}>
        <span className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 aria-hidden className="size-7" /></span>
        <h2 className="text-xl font-semibold text-slate-900">Message sent</h2>
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          Thanks for reaching out. We&apos;ve emailed a copy to <span className="font-medium text-slate-700">{sent}</span> and the team will reply there.
        </p>
        <Button variant="outline" className="mt-2 text-xs" onClick={() => setSent(null)}>Send another message</Button>
      </div>
    )
  }

  const label = "text-[11px] font-medium text-slate-700"
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate
        className={cn("flex w-full flex-col gap-4 rounded-3xl border bg-white p-5 shadow-xl shadow-slate-900/5 md:p-8", className)}>
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-slate-900">Send us a message</h2>
          <p className="text-[11px] text-muted-foreground">We read every message and reply by email.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel className={label}>Your name</FormLabel><FormControl><Input autoComplete="name" placeholder="Adaeze Okonkwo" className="h-11" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel className={label}>Email</FormLabel><FormControl><Input type="email" autoComplete="email" placeholder="you@example.com" className="h-11" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>

        <FormField control={form.control} name="topic" render={({ field }) => (
          <FormItem>
            <FormLabel className={label}>What is it about?</FormLabel>
            <div role="radiogroup" aria-label="Topic" className="flex flex-wrap gap-2">
              {CONTACT_TOPICS.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={field.value === t} onClick={() => field.onChange(t)}
                  className={cn("rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
                    field.value === t ? "border-primary bg-primary text-white" : "bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900")}>
                  {t}
                </button>
              ))}
            </div>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="message" render={({ field }) => (
          <FormItem><FormLabel className={label}>Message</FormLabel><FormControl><Textarea placeholder="Tell us how we can help. If it's about a payment or booking, include its reference." rows={6} className="resize-y" {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        <fieldset className="grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
          <legend className="sr-only">Prefer a call back?</legend>
          <p className="text-[11px] font-medium text-slate-700 sm:col-span-3">Prefer a call back? <span className="font-normal text-muted-foreground">Optional: tell us when suits you.</span></p>
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem><FormLabel className={label}>Phone</FormLabel><FormControl><Input type="tel" autoComplete="tel" inputMode="tel" placeholder="0803 000 0000" className="h-11 bg-white" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="desiredDate" render={({ field }) => (
            <FormItem><FormLabel className={label}>Day</FormLabel><FormControl><Input type="date" className="h-11 bg-white" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="desiredTime" render={({ field }) => (
            <FormItem><FormLabel className={label}>Time</FormLabel><FormControl><Input type="time" className="h-11 bg-white" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </fieldset>

        <Button type="submit" loading={form.formState.isSubmitting} className="h-11 w-full text-xs">
          {form.formState.isSubmitting ? "Sending…" : <>Send message <Send aria-hidden className="ml-1 size-4" /></>}
        </Button>
        <p className="text-center text-[10px] text-muted-foreground">
          We use your details only to reply. See our <a href="/privacy" className="text-primary underline underline-offset-2">Privacy Policy</a>.
        </p>
      </form>
    </Form>
  )
}
