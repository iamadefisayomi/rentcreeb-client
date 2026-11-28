import { Facebook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

/**
 * Google / Facebook sign-in. On the sign-up page `role` is the role just picked: a brand-new account is created
 * with it (an existing account just signs in and keeps its role).
 */
export const SocialAuth = ({ role, label = "Continue" }: { role?: string; label?: string }) => {
  const { loginWithSocial } = useAuth();
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      <Button type="button" onClick={() => loginWithSocial("google", role)} variant="outline" className="flex h-11 items-center justify-center gap-2 text-xs text-slate-700">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://cdn1.iconfinder.com/data/icons/google-s-logo/150/Google_Icons-09-512.png" alt="" className="aspect-square w-5 object-contain" />
        {label} with Google
      </Button>
      <Button type="button" onClick={() => loginWithSocial("facebook", role)} variant="outline" className="flex h-11 items-center justify-center gap-2 text-xs text-slate-700">
        <Facebook className="size-4 text-blue-600" />
        {label} with Facebook
      </Button>
    </div>
  );
};
