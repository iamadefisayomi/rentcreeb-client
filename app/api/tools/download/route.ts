import { NextResponse, type NextRequest } from "next/server";
import { API_URL, getAccessToken } from "@/lib/backend";

/**
 * Downloads for the business tools (accounting exports, import templates). The access token stays in its httpOnly
 * cookie and is attached here; only these two backend paths are allowed.
 */
export const dynamic = "force-dynamic";
const ALLOWED = [/^accounting\/export$/, /^imports\/template\/[a-z_]+$/];

export async function GET(req: NextRequest) {
  const path = (req.nextUrl.searchParams.get("path") ?? "").replace(/^\/+/, "");
  if (!ALLOWED.some((re) => re.test(path))) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ message: "Please sign in" }, { status: 401 });
  const qs = new URLSearchParams(req.nextUrl.searchParams); qs.delete("path");
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (process.env.RENTCREEB_WEB_KEY) headers["x-rentcreeb-web"] = process.env.RENTCREEB_WEB_KEY;
  const res = await fetch(`${API_URL}/${path}${qs.size ? `?${qs}` : ""}`, { headers, cache: "no-store" }).catch(() => null);
  if (!res) return NextResponse.json({ message: "We could not reach RentCreeb" }, { status: 503 });
  if (!res.ok) { const j: any = await res.json().catch(() => null); return NextResponse.json({ message: j?.error?.message ?? "Download failed" }, { status: res.status }); }
  return new NextResponse(res.body, { headers: { "content-type": res.headers.get("content-type") ?? "application/octet-stream", "content-disposition": res.headers.get("content-disposition") ?? "attachment" } });
}
