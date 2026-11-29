import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { api, ApiError, clearSessionCookies, getAccessToken, setSessionCookies, type Session } from "@/lib/backend";
import { toWebUser } from "@/lib/adapters";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";

/**
 * Same endpoints the website's auth client used with better-auth, now answered by the RentCreeb backend.
 * Responses keep better-auth's shapes ({ user }, { status }, errors as { message, code }).
 */
export const dynamic = "force-dynamic";

/** Roles anyone can sign up as (the app's role picker). */
const PUBLIC_ROLES = ["tenant", "landlord", "estate_manager", "artisan", "agent", "developer", "investor"];
const HINT = "rc_user"; // non-secret routing hint for proxy.ts: "<accountType>:<role>"
const PKCE = "rc_pkce";
/** Two-factor sign-in in progress: the server's challenge, kept out of page scripts (httpOnly, 10 minutes). */
const TWO_FA = "rc_2fa";
const twoFaCookie = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 };

async function signedIn(profile: any, session: Session, remember = true) {
  await setSessionCookies(session, remember);
  const user = toWebUser(profile)!;
  (await cookies()).set(HINT, `${user.accountType}:${user.role}`, { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 });
  return user;
}
const err = (e: unknown, fallback = 500) => {
  const status = e instanceof ApiError ? e.status : fallback;
  return NextResponse.json({ message: e instanceof Error ? e.message : "Something went wrong", code: e instanceof ApiError ? e.code : undefined }, { status });
};
const safeNext = (u: string | null, fallback = "/") => {
  if (!u) return fallback;
  // "/\evil.com" is treated by browsers like "//evil.com": no backslashes or protocol-relative paths.
  if (u.startsWith("/") && !u.startsWith("//") && !/[\\\s]/.test(u)) return u;
  try { const x = new URL(u); return x.origin === new URL(NEXT_PUBLIC_BASE_URL).origin ? x.pathname + x.search : fallback; } catch { return fallback; }
};
const absolute = (req: NextRequest, path: string) => new URL(path, req.nextUrl.origin);
const b64url = (b: Buffer) => b.toString("base64url");

/** Account fields the website edits → PATCH /users/me. */
function profilePatch(b: Record<string, any>) {
  const out: Record<string, unknown> = {};
  if (typeof b.name === "string" && b.name.trim()) {
    const [first, ...rest] = b.name.trim().split(/\s+/);
    out.firstName = first;
    if (rest.length) out.lastName = rest.join(" ");
  }
  if (b.image !== undefined) out.avatarUrl = b.image || null;
  if (b.username !== undefined) out.username = b.username || null;
  if (b.gender !== undefined) out.gender = ["male", "female", "other", "prefer_not_to_say"].includes(String(b.gender).toLowerCase()) ? String(b.gender).toLowerCase() : null;
  if (b.whatsapp !== undefined) out.whatsapp = b.whatsapp || null;
  if (b.phone !== undefined) out.phone = b.phone || null;
  if (b.accountType !== undefined) { out.role = b.accountType === "agent" ? "agent" : b.accountType === "landlord" ? "landlord" : "tenant"; out.onboardingCompleted = true; }
  return out;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ all: string[] }> }) {
  const path = (await ctx.params).all.join("/");
  const q = req.nextUrl.searchParams;
  try {
    switch (path) {
      case "get-session": {
        const token = await getAccessToken();
        if (!token) return NextResponse.json(null);
        const { profile } = await api("/users/me", { token });
        return NextResponse.json({ user: toWebUser(profile), session: { token: "hidden" } });
      }
      case "list-accounts": {
        const { accounts } = await api("/web/auth/accounts", { auth: "required" });
        return NextResponse.json(accounts);
      }
      // Google sign-in: PKCE through Supabase, the code comes back to /api/auth/callback/google.
      case "sign-in/social": {
        const provider = q.get("provider") ?? "google";
        if (provider !== "google" && provider !== "facebook") return NextResponse.redirect(absolute(req, `/api/auth/error?error=${encodeURIComponent(`${provider} sign-in is not available. Use Google or email.`)}`));
        const verifier = b64url(randomBytes(48));
        const challenge = b64url(createHash("sha256").update(verifier).digest());
        const redirectTo = `${req.nextUrl.origin}/api/auth/callback/${provider}`;
        const { url } = await api("/auth/oauth/start", { body: { provider, redirectTo, codeChallenge: challenge }, auth: "none" });
        const res = NextResponse.redirect(url);
        const role = PUBLIC_ROLES.includes(q.get("role") ?? "") ? q.get("role") : undefined;
        res.cookies.set(PKCE, JSON.stringify({ verifier, role, next: safeNext(q.get("callbackURL")), newUser: safeNext(q.get("newUserCallbackURL"), safeNext(q.get("callbackURL"))) }), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
        return res;
      }
      case "callback/google":
      case "callback/facebook": {
        const code = q.get("code");
        const saved = JSON.parse((await cookies()).get(PKCE)?.value ?? "null");
        (await cookies()).delete(PKCE);
        if (!code || !saved?.verifier) return NextResponse.redirect(absolute(req, `/api/auth/error?error=${encodeURIComponent(q.get("error_description") ?? "Google sign-in was cancelled")}`));
        const out = await api("/auth/oauth/finish", { body: { code, codeVerifier: saved.verifier, source: "website", ...(saved.role ? { role: saved.role } : {}) }, auth: "none" });
        if (out.twoFactorRequired) {
          (await cookies()).set(TWO_FA, JSON.stringify({ challenge: out.challenge, remember: true, next: out.isNewUser ? saved.newUser : saved.next }), twoFaCookie);
          return NextResponse.redirect(absolute(req, `/signin?twofactor=${out.method}&to=${encodeURIComponent(out.destination ?? "")}`));
        }
        await signedIn(out.profile, out.session);
        return NextResponse.redirect(absolute(req, out.isNewUser ? saved.newUser : saved.next));
      }
      // Links in emails sent by the backend.
      case "verify-email": {
        const out = await api("/web/auth/confirm", { body: { token: q.get("token") }, auth: "none" });
        await signedIn(out.profile, out.session);
        return NextResponse.redirect(absolute(req, safeNext(q.get("callbackURL"), "/dashboard/account")));
      }
      case "change-email": {
        const out = await api("/web/auth/change-email/confirm", { body: { token: q.get("token") }, auth: "none" });
        await signedIn(out.profile, out.session);
        return NextResponse.redirect(absolute(req, safeNext(q.get("callbackURL"), "/dashboard/account")));
      }
      default:
        return NextResponse.json({ message: "Not found" }, { status: 404 });
    }
  } catch (e) {
    if (["sign-in/social", "callback/google", "callback/facebook", "verify-email", "change-email"].includes(path))
      return NextResponse.redirect(absolute(req, `/api/auth/error?error=${encodeURIComponent(e instanceof Error ? e.message : "Sign-in failed")}`));
    return err(e);
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ all: string[] }> }) {
  const path = (await ctx.params).all.join("/");
  const b: Record<string, any> = await req.json().catch(() => ({}));
  try {
    switch (path) {
      case "sign-in/email": {
        const out = await api("/auth/login", { body: { identifier: String(b.email ?? "").trim(), password: b.password }, auth: "none" });
        if (out.twoFactorRequired) {
          (await cookies()).set(TWO_FA, JSON.stringify({ challenge: out.challenge, remember: b.rememberMe !== false, next: safeNext(b.callbackURL ?? null) }), twoFaCookie);
          return NextResponse.json({ user: null, twoFactor: { method: out.method, destination: out.destination } });
        }
        const user = await signedIn(out.profile, out.session, b.rememberMe !== false);
        return NextResponse.json({ user, redirect: false });
      }
      // Two-factor sign-in, step 2: the code (the challenge comes from the cookie set above).
      case "two-factor/verify": {
        const saved = JSON.parse((await cookies()).get(TWO_FA)?.value ?? "null");
        if (!saved?.challenge) return NextResponse.json({ message: "This sign-in has expired. Please sign in again.", code: "CHALLENGE_EXPIRED" }, { status: 401 });
        const out = await api("/auth/2fa/verify", { body: { challenge: saved.challenge, code: String(b.code ?? "") }, auth: "none" });
        const user = await signedIn(out.profile, out.session, saved.remember !== false);
        (await cookies()).delete(TWO_FA);
        return NextResponse.json({ user, redirect: saved.next || "/" });
      }
      case "two-factor/resend": {
        const saved = JSON.parse((await cookies()).get(TWO_FA)?.value ?? "null");
        if (!saved?.challenge) return NextResponse.json({ message: "This sign-in has expired. Please sign in again.", code: "CHALLENGE_EXPIRED" }, { status: 401 });
        const out = await api("/auth/2fa/resend", { body: { challenge: saved.challenge }, auth: "none" });
        return NextResponse.json({ method: out.method, destination: out.destination });
      }
      case "sign-up/email": {
        await api("/web/auth/register", {
          body: { name: b.name, email: b.email, password: b.password, username: b.username || undefined, accountType: b.accountType ?? "renter", ...(PUBLIC_ROLES.includes(b.role) ? { role: b.role } : {}), callbackURL: b.callbackURL ? new URL(safeNext(b.callbackURL), NEXT_PUBLIC_BASE_URL).toString() : undefined },
          auth: "none",
        });
        return NextResponse.json({ user: null, token: null });
      }
      case "send-verification-email":
        await api("/web/auth/resend-confirmation", { body: { email: b.email, callbackURL: b.callbackURL }, auth: "none" });
        return NextResponse.json({ status: true });
      case "sign-out": {
        const token = await getAccessToken();
        if (token) await api("/auth/logout", { method: "POST", token }).catch(() => undefined);
        await clearSessionCookies();
        (await cookies()).delete(HINT);
        return NextResponse.json({ success: true });
      }
      case "update-user": {
        const { profile } = await api("/users/me", { method: "PATCH", body: profilePatch(b), auth: "required" });
        const user = toWebUser(profile)!;
        (await cookies()).set(HINT, `${user.accountType}:${user.role}`, { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30 });
        return NextResponse.json({ status: true, user });
      }
      case "change-email":
        await api("/web/auth/change-email", { body: { newEmail: b.newEmail, callbackURL: b.callbackURL ? new URL(safeNext(b.callbackURL), NEXT_PUBLIC_BASE_URL).toString() : undefined }, auth: "required" });
        return NextResponse.json({ status: true });
      case "change-password":
        await api("/auth/change-password", { body: { currentPassword: b.currentPassword, newPassword: b.newPassword, password: b.newPassword }, auth: "required" });
        return NextResponse.json({ status: true });
      case "set-password":
        await api("/web/auth/set-password", { body: { password: b.newPassword }, auth: "required" });
        return NextResponse.json({ status: true });
      case "unlink-account":
        await api("/web/auth/unlink", { body: { provider: b.providerId }, auth: "required" });
        return NextResponse.json({ status: true });
      case "request-password-reset":
      case "forget-password":
        await api("/web/auth/forgot-password", { body: { email: b.email, redirectTo: b.redirectTo }, auth: "none" });
        return NextResponse.json({ status: true });
      case "reset-password":
        await api("/web/auth/reset-password", { body: { token: b.token, password: b.newPassword }, auth: "none" });
        return NextResponse.json({ status: true });
      default:
        return NextResponse.json({ message: "Not found" }, { status: 404 });
    }
  } catch (e) {
    return err(e);
  }
}
