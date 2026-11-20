import { getCurrentUser } from "@/actions/auth";
import { getProperties } from "@/actions/properties";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  try {
    // const user = await getCurrentUser()
    // if (!user) throw new Error("invalid request!")
    //   // 
    const url = new URL(req.url);
    const page = Number(url.searchParams.get("page") || "1");
    const limit = Number(url.searchParams.get("limit") || "20");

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
    console.error(err);
    return NextResponse.json({ properties: [] }, { status: 500 });
  }
}