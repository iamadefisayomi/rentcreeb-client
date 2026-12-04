import { cookies, headers as nextHeaders } from "next/headers";
import { cache } from "react";

/**
 * The website talks to the same RentCreeb backend as the mobile app (Express + Supabase + Bunny).
 * Sign-in tokens live in httpOnly cookies; every server action / route handler calls the API through `api()`.
 */
export const API_URL = `${(process.env.RENTCREEB_API_URL || process.env.NEXT_PUBLIC_RENTCREEB_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://rentcreeb-backend-v1.onrender.com")).replace(/\/+$/, "")}/api/v1`;

export const COOKIE = { access: "rc_at", refresh: "rc_rt", expires: "rc_exp" } as const;

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type Session = { access_token: string; refresh_token: string; expires_at?: number; expires_in?: number };

const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

/** Store a backend session in cookies (only works in route handlers and server actions). */
export async function setSessionCookies(s: Session, remember = true) {
  const jar = await cookies();
  const expiresAt = s.expires_at ?? Math.floor(Date.now() / 1000) + (s.expires_in ?? 3600);
  const long = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24; // refresh token lifetime we keep
  jar.set(COOKIE.access, s.access_token, cookieOpts(long));
  jar.set(COOKIE.refresh, s.refresh_token, cookieOpts(long));
  jar.set(COOKIE.expires, String(expiresAt), cookieOpts(long));
}

export async function clearSessionCookies() {
  const jar = await cookies();
  for (const name of Object.values(COOKIE)) jar.delete(name);
}

async function rawFetch(path: string, init: RequestInit & { token?: string | null; revalidate?: number } = {}) {
  const { token, revalidate, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  // Marks requests from this web server so the backend rate-limits per visitor, not per server IP (server-only secret).
  if (process.env.RENTCREEB_WEB_KEY) {
    headers.set("x-rentcreeb-web", process.env.RENTCREEB_WEB_KEY);
    // Sign-in, sign-up, password reset and website forms are rate-limited strictly per visitor: pass the visitor's IP
    // (trusted by the backend only together with the key above). Only on these uncached calls, which always run
    // per request (route handlers / server actions), so pre-built pages stay pre-built.
    if (!revalidate && /^\/(auth|web)\//.test(path)) {
      try {
        const h = await nextHeaders();
        const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim();
        if (ip) headers.set("x-rentcreeb-client-ip", ip);
      } catch { /* not inside a request */ }
    }
  }
  if (rest.body && !(rest.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  // Public, anonymous GETs may be cached by Next's data cache; everything signed-in or mutating is always fresh.
  const caching: RequestInit = revalidate && !token ? { next: { revalidate } } as RequestInit : { cache: "no-store" };
  return fetch(`${API_URL}${path}`, { ...rest, headers, ...caching });
}

/**
 * The current access token, refreshed when it is about to expire. In server components cookies are read-only,
 * so a refreshed token is used for this request and saved by the next route handler / action.
 */
export const getAccessToken = cache(async (): Promise<string | null> => {
  const jar = await cookies();
  const at = jar.get(COOKIE.access)?.value;
  const rt = jar.get(COOKIE.refresh)?.value;
  const exp = Number(jar.get(COOKIE.expires)?.value ?? 0);
  if (!at && !rt) return null;
  if (at && exp - 60 > Date.now() / 1000) return at;
  if (!rt) return at ?? null;
  const res = await rawFetch("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken: rt }) }).catch(() => null);
  if (!res?.ok) {
    try { await clearSessionCookies(); } catch { /* read-only in server components */ }
    return null;
  }
  const { session } = (await res.json()) as { session: Session };
  try { await setSessionCookies(session); } catch { /* read-only in server components */ }
  return session.access_token;
});

type ApiOpts = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  /** "optional" (default): send the token when signed in. "required": throw 401 when signed out. "none": never send it. */
  auth?: "optional" | "required" | "none";
  token?: string | null;
  /**
   * Seconds a public GET may be served from cache. Implies `auth: "none"` (a cached answer must be the same for
   * everyone), so only use it for data that does not depend on who is signed in: plans, public listings, reviews.
   */
  revalidate?: number;
};

export async function api<T = any>(path: string, opts: ApiOpts = {}): Promise<T> {
  const auth = opts.revalidate ? "none" : opts.auth ?? "optional";
  const token = opts.token !== undefined ? opts.token : auth === "none" ? null : await getAccessToken();
  if (auth === "required" && !token) throw new ApiError(401, "Please sign in to continue", "UNAUTHORIZED");
  const qs = opts.query
    ? "?" + new URLSearchParams(Object.entries(opts.query).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)])).toString()
    : "";
  const body = opts.body === undefined ? undefined : opts.body instanceof FormData ? opts.body : JSON.stringify(opts.body);
  let res: Response;
  try {
    const method = opts.method ?? (body ? "POST" : "GET");
    res = await rawFetch(path + (qs === "?" ? "" : qs), { method, body, token, revalidate: method === "GET" ? opts.revalidate : undefined });
  } catch {
    throw new ApiError(503, "We could not reach RentCreeb. Check your connection and try again.", "NETWORK");
  }
  if (res.status === 204) return undefined as T;
  const json: any = await res.json().catch(() => null);
  if (!res.ok) {
    const e = json?.error ?? json;
    const issues = Array.isArray(e?.details) ? e.details : Array.isArray(e?.issues) ? e.issues : null;
    const msg = issues?.[0]?.message ?? e?.message ?? json?.message ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, msg, e?.code, e?.details);
  }
  return json as T;
}

/**
 * The signed-in user's backend profile, fetched once per request no matter how many actions ask for it.
 * Throws 401 when signed out, like `api(..., { auth: "required" })`.
 */
export const getMyProfile = cache(async (): Promise<any> => (await api<{ profile: any }>("/users/me", { auth: "required" })).profile);

/** True only when the backend said the thing does not exist (not when it was slow, asleep or failing). */
export const isNotFound = (e: unknown) => e instanceof ApiError && e.status === 404;

/**
 * GET for public pages people reach from shared links (profiles, listings, projects). The backend can be waking up
 * (first request after a quiet spell), so network errors and 5xx are retried briefly. Only a real 404 should become a
 * "page not found"; anything else is thrown so the page shows the retryable error screen and nothing wrong is cached.
 */
export async function publicApi<T = any>(path: string, opts: ApiOpts = {}): Promise<T> {
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await api<T>(path, opts); }
    catch (e) {
      if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) throw e;
      last = e;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
  throw last;
}

/** Server-action style result used throughout the website: { success, message, data }. */
export const fail = (err: unknown) => ({
  success: false as const,
  data: null as any,
  message: err instanceof Error ? err.message : typeof err === "string" ? err : "Something went wrong",
});
