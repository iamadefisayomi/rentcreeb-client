// app/api/states-data/route.ts
import { NextRequest, NextResponse } from "next/server";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";
import statesData from "@/_data/nigeriaStatesLgaCity.json";

// Nigeria states → LGAs → wards. Fixed reference data, exported from the old database into _data/ (no DB needed).
const ALLOWED_ORIGINS = [NEXT_PUBLIC_BASE_URL, "http://localhost:3000"];

export async function GET(req: NextRequest) {
  const origin = req.headers.get("origin") || "";
  const referer = req.headers.get("referer") || "";
  const isAllowed = ALLOWED_ORIGINS.includes(origin) || ALLOWED_ORIGINS.some((allowed) => referer.startsWith(allowed));
  if (!isAllowed) return NextResponse.json({ success: false, message: "Unauthorized request" }, { status: 403 });

  return NextResponse.json(
    { success: true, message: "All Nigeria states and cities", data: statesData },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
