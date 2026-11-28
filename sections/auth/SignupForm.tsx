import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import yup from "yup";
import { Check, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { signupSchema } from "./formSchemas";

type SignupFormData = yup.InferType<typeof signupSchema>;
const field = "h-11 bg-slate-50 text-xs";
const RULES: [string, (p: string) => boolean][] = [["8+ characters", (p) => p.length >= 8], ["An uppercase letter", (p) => /[A-Z]/.test(p)], ["A number", (p) => /\d/.test(p)]];

/** Email sign-up for the role chosen on the page. A confirmation link is emailed before the first sign-in. */
export default function SignupForm({ role, roleTitle }: { role: string; roleTitle: string }) {
  const { emailSignup } = useAuth();
  const [viewPass, setViewPass] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState(false);
  const form = useForm<SignupFormData>({ resolver: yupResolver(signupSchema), defaultValues: { fullName: "", email: "", username: "", password: "" } });
  const password = form.watch("password") ?? "";

  const onSubmit = (data: SignupFormData) => emailSignup({ ...data, username: data.username || undefined, setConfirmEmail, role });

  return (
    <div className="w-full">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="fullName" render={({ field: f }) => (
              <FormItem><FormLabel className="text-[11px]">Full name</FormLabel><FormControl><Input autoComplete="name" className={field} placeholder="First and last name" {...f} /></FormControl><FormMessage className="text-[10px]" /></FormItem>
            )} />
            <FormField control={form.control} name="username" render={({ field: f }) => (
              <FormItem><FormLabel className="text-[11px]">Username <span className="font-normal text-muted-foreground">(optional)</span></FormLabel><FormControl><Input autoComplete="username" className={field} placeholder="e.g. ada.homes" {...f} value={f.value ?? ""} /></FormControl><FormMessage className="text-[10px]" /></FormItem>
            )} />
          </div>
          <FormField control={form.control} name="email" render={({ field: f }) => (
            <FormItem><FormLabel className="text-[11px]">Email</FormLabel><FormControl><Input type="email" autoComplete="email" className={field} placeholder="you@email.com" {...f} /></FormControl><FormMessage className="text-[10px]" /></FormItem>
          )} />
          <FormField control={form.control} name="password" render={({ field: f }) => (
            <FormItem>
              <FormLabel className="text-[11px]">Password</FormLabel>
              <FormControl>
                <div className="relative flex items-center">
                  <Input type={viewPass ? "text" : "password"} autoComplete="new-password" className={cn(field, "pr-10")} placeholder="Create a password" {...f} />
                  <button type="button" aria-label={viewPass ? "Hide password" : "Show password"} className="absolute right-3 text-primary" onClick={() => setViewPass((v) => !v)}>
                    {viewPass ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </button>
                </div>
              </FormControl>
              <ul className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                {RULES.map(([label, ok]) => (
                  <li key={label} className={cn("flex items-center gap-1 text-[10px]", ok(password) ? "text-emerald-600" : "text-muted-foreground")}>
                    <Check className="size-3" />{label}
                  </li>
                ))}
              </ul>
            </FormItem>
          )} />
          <Button type="submit" disabled={form.formState.isSubmitting} loading={form.formState.isSubmitting} className="mt-1 h-11 text-xs">
            Create {roleTitle} account
          </Button>
        </form>
      </Form>
      <ConfirmEmailVerification confirmEmail={confirmEmail} email={form.getValues("email")} />
    </div>
  );
}

export function ConfirmEmailVerification({ confirmEmail, email }: { confirmEmail: boolean; email?: string }) {
  return (
    <AlertDialog open={confirmEmail}>
      <AlertDialogContent className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/confirmEmail.svg" alt="" className="size-36 object-contain" />
        <AlertDialogTitle className="text-base font-semibold">Check your email</AlertDialogTitle>
        <AlertDialogDescription className="text-xs text-muted-foreground">
          We sent a confirmation link to {email ? <b className="text-slate-700">{email}</b> : "your inbox"}. Click it to finish creating your account and sign in.
        </AlertDialogDescription>
      </AlertDialogContent>
    </AlertDialog>
  );
}
