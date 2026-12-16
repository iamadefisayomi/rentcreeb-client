import { NextResponse } from "next/server";
import { api, ApiError } from "@/lib/backend";

/** Downloads a copy of the signed-in person's data (NDPA 2023 right of access and portability) as a JSON file. */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await api("/users/me/export", { auth: "required" });
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="rentcreeb-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 500;
    return NextResponse.json({ message: e instanceof Error ? e.message : "Could not prepare your data" }, { status: status || 500 });
  }
}
