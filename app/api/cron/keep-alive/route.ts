// app/api/cron/keep-alive/route.ts
import { NextResponse } from "next/server";
import { API_URL } from "@/lib/backend";

/** Keeps the RentCreeb backend (Render) warm; the database is Supabase, which needs no keep-alive. */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_JOB_TOKEN}`) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  try {
    const res = await fetch(`${API_URL.replace(/\/api\/v1$/, "")}/health`, { cache: "no-store" });
    return NextResponse.json({ success: res.ok, backend: res.ok ? "Online" : `Status ${res.status}` });
  } catch {
    return NextResponse.json({ success: false, error: "Backend unreachable" }, { status: 500 });
  }
}
