"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { claimReferral } from "@/actions/growth";
import { useAuth } from "@/hooks/useAuth";
import useAlert from "@/hooks/useAlert";

/**
 * Invite links (rentcreeb.com/signup?ref=CODE): remember the code from the link, then claim it once the person is
 * signed in. The backend decides whether it counts (new accounts only, caps); nothing happens for anyone else.
 */
export default function ReferralCapture() {
  const sp = useSearchParams();
  const { user } = useAuth();
  const { setAlert } = useAlert();
  useEffect(() => {
    const ref = sp.get("ref");
    if (ref && /^[A-Za-z0-9-]{4,20}$/.test(ref)) { try { localStorage.setItem("rc_ref", ref.toUpperCase()); } catch { /* private mode */ } }
  }, [sp]);
  useEffect(() => {
    if (!user) return;
    let code: string | null = null;
    try { code = localStorage.getItem("rc_ref"); } catch { code = null; }
    if (!code) return;
    try { localStorage.removeItem("rc_ref"); } catch { /* ignore */ }
    claimReferral(code).then((r) => { if (r.success) setAlert(r.message, "success"); }).catch(() => null);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
