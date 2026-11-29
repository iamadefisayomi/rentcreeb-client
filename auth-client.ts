"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { WebUser } from "@/lib/adapters";
import { useChatStore } from "@/contexts/chatStore";

/**
 * Browser side of sign-in, with the same methods the pages used from better-auth's client.
 * Requests go to this site's /api/auth/* handlers, which call the RentCreeb backend and keep the tokens in
 * httpOnly cookies. The one exception is live chat: /api/rc/realtime hands the browser the current access token
 * for Supabase Realtime, closed again on sign-out.
 */
type AuthError = { message: string; code?: string; status: number };
type Result<T> = { data: T | null; error: AuthError | null };
type SessionData = { user: WebUser; session: { token: string } } | null;

async function call<T = any>(path: string, init?: { method?: "GET" | "POST"; body?: unknown }): Promise<Result<T>> {
  try {
    const res = await fetch(`/api/auth/${path}`, {
      method: init?.method ?? (init?.body !== undefined ? "POST" : "GET"),
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) return { data: null, error: { message: json?.message ?? "Something went wrong", code: json?.code, status: res.status } };
    return { data: json as T, error: null };
  } catch {
    return { data: null, error: { message: "We could not reach RentCreeb. Check your connection.", status: 0 } };
  }
}

// ── Shared session store (every useSession() sees the same state) ──
let state: { data: SessionData; isPending: boolean; error: AuthError | null } = { data: null, isPending: true, error: null };
let inflight: Promise<void> | null = null;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const setState = (s: Partial<typeof state>) => { state = { ...state, ...s }; emit(); };

function refetch(): Promise<void> {
  if (!inflight) {
    inflight = call<SessionData>("get-session").then(({ data, error }) => {
      loaded = true;
      setState({ data: data ?? null, error, isPending: false });
    }).finally(() => { inflight = null; });
  }
  return inflight;
}
const serverSnapshot = { data: null, isPending: true, error: null };

function useSession() {
  const snap = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
    () => serverSnapshot as typeof state,
  );
  useEffect(() => { if (!loaded) void refetch(); }, []);
  return { ...snap, refetch };
}

const go = (url?: string) => { if (url && typeof window !== "undefined") window.location.href = url; };

export const authClient = {
  useSession,
  getSession: () => call<SessionData>("get-session"),
  signIn: {
    email: async (b: { email: string; password: string; rememberMe?: boolean; callbackURL?: string }) => {
      const r = await call<{ user: WebUser | null; twoFactor?: { method: "sms" | "email"; destination: string } }>("sign-in/email", { body: b });
      // Two-factor on: nothing is signed in yet; the form shows the code step.
      if (!r.error && !r.data?.twoFactor) { await refetch(); if (b.callbackURL) go(b.callbackURL); }
      return r;
    },
    /** `role`: the role picked on the sign-up page; only applied when Google creates a new account. */
    social: async (b: { provider: string; callbackURL?: string; newUserCallbackURL?: string; role?: string }) => {
      const qs = new URLSearchParams({ provider: b.provider, ...(b.callbackURL ? { callbackURL: b.callbackURL } : {}), ...(b.newUserCallbackURL ? { newUserCallbackURL: b.newUserCallbackURL } : {}), ...(b.role ? { role: b.role } : {}) });
      go(`/api/auth/sign-in/social?${qs}`);
      return { data: { redirect: true }, error: null } as Result<{ redirect: boolean }>;
    },
  },
  /** Two-factor sign-in, step 2 (the challenge is in an httpOnly cookie set by the server). */
  twoFactor: {
    verify: async (code: string) => {
      const r = await call<{ user: WebUser; redirect: string }>("two-factor/verify", { body: { code } });
      if (!r.error) { await refetch(); go(r.data?.redirect || "/"); }
      return r;
    },
    resend: () => call<{ method: "sms" | "email"; destination: string }>("two-factor/resend", { body: {} }),
  },
  signUp: {
    email: (b: { name: string; email: string; password: string; username?: string; accountType?: string; role?: string; callbackURL?: string }) => call("sign-up/email", { body: b }),
  },
  signOut: async (opts?: { fetchOptions?: { onSuccess?: () => void } }) => {
    const r = await call<{ success: boolean }>("sign-out", { body: {} });
    setState({ data: null, isPending: false });
    // Close live chat for the old session (Realtime connection + polling), then start fresh as signed out.
    const chat = useChatStore.getState();
    if (chat.socket) { chat.disconnect(); chat.connect(); }
    if (!r.error) opts?.fetchOptions?.onSuccess?.();
    return r;
  },
  updateUser: async (b: Record<string, unknown>) => {
    const r = await call<{ status: boolean; user: WebUser }>("update-user", { body: b });
    if (!r.error && r.data?.user) setState({ data: { user: r.data.user, session: state.data?.session ?? { token: "hidden" } } });
    return r;
  },
  changeEmail: (b: { newEmail: string; callbackURL?: string }) => call<{ status: boolean }>("change-email", { body: b }),
  changePassword: (b: { currentPassword: string; newPassword: string; revokeOtherSessions?: boolean }) => call<{ status: boolean }>("change-password", { body: b }),
  /** Google-only accounts: add a password so they can also sign in with email. */
  setPassword: (b: { newPassword: string }) => call<{ status: boolean }>("set-password", { body: b }),
  sendVerificationEmail: (b: { email: string; callbackURL?: string }) => call<{ status: boolean }>("send-verification-email", { body: b }),
  listAccounts: () => call<{ id: string; providerId: string; accountId: string; createdAt?: string }[]>("list-accounts"),
  unlinkAccount: (b: { providerId: string }) => call<{ status: boolean }>("unlink-account", { body: b }),
  requestPasswordReset: (b: { email: string; redirectTo?: string }) => call<{ status: boolean }>("request-password-reset", { body: b }),
  forgetPassword: (b: { email: string; redirectTo?: string }) => call<{ status: boolean }>("request-password-reset", { body: b }),
  resetPassword: (b: { newPassword: string; token: string }) => call<{ status: boolean }>("reset-password", { body: b }),
  /** Types only (what better-auth exposed as authClient.$Infer). */
  $Infer: {} as { Session: { user: WebUser; session: { token: string } } },
};
