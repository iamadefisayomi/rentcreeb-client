import { NextResponse, type NextRequest } from "next/server";
import { api, ApiError } from "@/lib/backend";

/**
 * Same-origin bridge for the few backend calls the browser makes itself (live chat updates). The access token
 * stays in its httpOnly cookie and is attached here. Only the chat endpoints below are allowed.
 */
export const dynamic = "force-dynamic";

const ALLOWED: { method: "GET" | "POST"; re: RegExp }[] = [
  { method: "GET", re: /^conversations$/ },
  { method: "GET", re: /^conversations\/[0-9a-f-]{36}$/ },
  { method: "GET", re: /^conversations\/[0-9a-f-]{36}\/messages$/ },
  { method: "GET", re: /^conversations\/[0-9a-f-]{36}\/activity$/ },
  // One message: a fresh signed link for an attachment that arrived over Realtime.
  { method: "GET", re: /^conversations\/[0-9a-f-]{36}\/messages\/[0-9a-f-]{36}$/ },
  { method: "POST", re: /^conversations\/[0-9a-f-]{36}\/typing$/ },
  { method: "POST", re: /^conversations\/[0-9a-f-]{36}\/read$/ },
];

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }>; }, method: "GET" | "POST") {
  const path = (await ctx.params).path.join("/");
  if (!ALLOWED.some((a) => a.method === method && a.re.test(path))) return NextResponse.json({ message: "Not found" }, { status: 404 });
  try {
    const query = Object.fromEntries(req.nextUrl.searchParams.entries());
    const body = method === "POST" ? await req.json().catch(() => ({})) : undefined;
    const out = await api(`/${path}`, { method, query, body, auth: "required" });
    return out === undefined ? new NextResponse(null, { status: 204 }) : NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ message: e instanceof Error ? e.message : "Error" }, { status: e instanceof ApiError ? e.status : 500 });
  }
}

export const GET = (req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) => handle(req, ctx, "GET");
export const POST = (req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) => handle(req, ctx, "POST");
