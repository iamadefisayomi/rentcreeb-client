import { NextRequest, NextResponse } from "next/server";

/**
 * Route guard. It only reads cookies (no backend call per page view): the sign-in cookies set by /api/auth/*
 * and a non-secret "<accountType>:<role>" hint. Pages and the backend still check access themselves.
 */
export default async function proxy(req: NextRequest) {
  const signedIn = !!(req.cookies.get("rc_rt")?.value || req.cookies.get("rc_at")?.value);
  const [accountType] = (req.cookies.get("rc_user")?.value ?? "").split(":");
  const path = req.nextUrl.pathname;

  if (signedIn && (path.includes("signup") || path.includes("signin"))) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (!signedIn && path.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/signin", req.url));
  }
  if (accountType !== "agent" && path.includes("/tools")) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (!signedIn && path.startsWith("/messages")) {
    return NextResponse.redirect(new URL("/signin", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.png$).*)"],
};
