import { NextResponse, type NextRequest } from "next/server";
import { API_URL, getAccessToken } from "@/lib/backend";

/**
 * First-party analytics collector (same origin, so no third-party requests from visitors' browsers). Forwards a
 * batch to the backend with the visitor's user agent and Vercel's geo headers. No IP address is stored by RentCreeb.
 * Always answers 204: analytics must never break a page.
 */
export const dynamic = "force-dynamic";
const MAX = 64 * 1024;

export async function POST(req: NextRequest) {
  try {
    const len = Number(req.headers.get("content-length") ?? 0);
    if (len > MAX) return new NextResponse(null, { status: 204 });
    const body = await req.text();
    if (!body || body.length > MAX) return new NextResponse(null, { status: 204 });
    const h = req.headers;
    const headers: Record<string, string> = { "content-type": "application/json", "x-rentcreeb-ua": (h.get("user-agent") ?? "").slice(0, 400) };
    if (process.env.RENTCREEB_WEB_KEY) {
      headers["x-rentcreeb-web"] = process.env.RENTCREEB_WEB_KEY;
      const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim();
      if (ip) headers["x-rentcreeb-client-ip"] = ip; // rate limiting only; never stored
      for (const [from, to] of [["x-vercel-ip-country", "country"], ["x-vercel-ip-country-region", "region"], ["x-vercel-ip-city", "city"]] as const) {
        const v = h.get(from); if (v) headers[`x-rentcreeb-geo-${to}`] = v.slice(0, 120);
      }
    }
    const token = await getAccessToken().catch(() => null);
    if (token) headers.authorization = `Bearer ${token}`;
    await fetch(`${API_URL}/web/analytics`, { method: "POST", headers, body, cache: "no-store", signal: AbortSignal.timeout(4000) }).catch(() => null);
  } catch { /* never fail */ }
  return new NextResponse(null, { status: 204 });
}
