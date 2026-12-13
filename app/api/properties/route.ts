import { getProperties } from "@/actions/properties";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    // Bounded like the listing pages: one request can't ask the API for thousands of listings.
    const page = Math.min(500, Math.max(1, Math.floor(Number(url.searchParams.get("page")) || 1)));
    const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get("limit")) || 20)));

    const filters: Record<string, any> = {};
    url.searchParams.forEach((value, key) => {
      if (!["page", "limit"].includes(key)) filters[key] = value;
    });

    // "Load more" on /for-sale or /short-let does not send the listing type: take it from the page it came from.
    if (!filters.listedIn && !filters.listenIn) {
      const from = new URL(req.headers.get("referer") || "http://x/", "http://x").pathname;
      const kind = ["for-sale", "short-let", "for-rent"].find((k) => from.startsWith(`/${k}`));
      if (kind) filters.listedIn = kind;
    }

    const { properties } = await getProperties({
      filters,
      limit,
      page,
    });

    return NextResponse.json({ properties });
  } catch (err) {
    console.error("GET /api/properties failed:", (err as Error)?.message);
    return NextResponse.json({ properties: [] }, { status: 500 });
  }
}