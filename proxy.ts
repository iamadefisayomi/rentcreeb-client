import { NextRequest, NextResponse } from "next/server";
import { LISTER_ROLES } from "@/lib/roles";

/**
 * Route guard. It reads the sign-in cookies set by /api/auth/* and a non-secret role hint (rc_user), so
 * there is no backend call per page view (pages and the backend still check access themselves). The only backend
 * call is the maintenance switch (and the Control centre's hidden pages), checked at most once a minute.
 */
const API = `${(process.env.RENTCREEB_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://rentcreeb-backend-v1.onrender.com")).replace(/\/+$/, "")}/api/v1`;
let maintenance = { on: false, at: 0 };
// Pages hidden in the admin Control centre (by hand, or because their feature is switched off). Checked with maintenance.
let hiddenPages: string[] = [];
// Redirects managed in Admin → SEO (exact paths). Only internal destinations are honoured, re-checked here.
let seoRedirects = new Map<string, { to: string | null; status: number }>();
const internal = (p: unknown): p is string => typeof p === "string" && /^\/(?!\/)[A-Za-z0-9/_\-.?=&]*$/.test(p);
const LISTER_ONLY = /^\/dashboard\/tools\/(properties|add-new|details|applications|shortlets)(\/|$)/;
async function inMaintenance() {
  if (Date.now() - maintenance.at < 60_000) return maintenance.on;
  try {
    const r = await fetch(`${API}/config`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    const j = r.ok ? await r.json() : null;
    maintenance = { on: !!j?.maintenance, at: Date.now() };
    hiddenPages = Array.isArray(j?.site?.hiddenPages) ? j.site.hiddenPages.filter((p: unknown) => typeof p === "string" && p.startsWith("/") && p !== "/") : [];
    const seo = await fetch(`${API}/seo/config`, { cache: "no-store", signal: AbortSignal.timeout(3000) }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (seo && Array.isArray(seo.redirects)) {
      seoRedirects = new Map(seo.redirects.filter((x: any) => internal(x.from_path) && (x.status === 410 || internal(x.to_path)))
        .map((x: any) => [String(x.from_path).replace(/\/+$/, "") || "/", { to: x.to_path ?? null, status: Number(x.status) }]));
    }
  } catch {
    maintenance = { on: false, at: Date.now() }; // backend unreachable: let pages show their own errors
  }
  return maintenance.on;
}

export default async function proxy(req: NextRequest) {
  const signedIn = !!(req.cookies.get("rc_rt")?.value || req.cookies.get("rc_at")?.value);
  // The active role. Older cookies were "<accountType>:<role>": the role is always the last part.
  const role = (req.cookies.get("rc_user")?.value ?? "").split(":").pop() ?? "";
  const path = req.nextUrl.pathname;

  // Maintenance (admin dashboard switch or MAINTENANCE_MODE on the backend). Admins can still use the site.
  if (path !== "/maintenance" && role !== "admin" && (await inMaintenance())) {
    return NextResponse.rewrite(new URL("/maintenance", req.url));
  }
  if (path === "/maintenance" && !req.nextUrl.searchParams.has("preview") && !(await inMaintenance())) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Admin-managed redirects: 301/302 to another page on this site, or 410 Gone for pages removed for good.
  const red = seoRedirects.get(path.replace(/\/+$/, "") || "/");
  if (red) {
    if (red.status === 410) return new NextResponse("This page has been removed.", { status: 410, headers: { "X-Robots-Tag": "noindex" } });
    if (red.to) return NextResponse.redirect(new URL(red.to, req.url), red.status === 302 ? 302 : 301);
  }

  // Hidden pages go to the homepage (admins can still open them to check).
  if (role !== "admin" && hiddenPages.some((p) => path === p || path.startsWith(`${p}/`))) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (signedIn && (path.includes("signup") || path.includes("signin"))) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (!signedIn && path.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/signin", req.url));
  }
  // Listing tools are for listers (agents, landlords, managers). Other dashboard tools (assistant, campaigns,
  // accounting, import, team, plan, promotions…) are open to any signed-in role: the backend decides what each may do.
  // Public calculators under /tools stay public.
  if (!LISTER_ROLES.includes(role) && LISTER_ONLY.test(path)) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  if (!signedIn && path.startsWith("/messages")) {
    return NextResponse.redirect(new URL("/signin", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|maintenance/|.*\\.(?:png|svg|jpg|jpeg|webp|ico|mp4|webm|vtt)$).*)"],
};
