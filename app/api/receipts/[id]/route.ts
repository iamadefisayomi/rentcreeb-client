import { NextResponse, type NextRequest } from "next/server";
import { API_URL, getAccessToken } from "@/lib/backend";

/** "Download Receipt": the backend's PDF receipt, fetched with the signed-in user's token. */
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const token = await getAccessToken();
  if (!token) return NextResponse.redirect(new URL("/signin", _req.url));
  const res = await fetch(`${API_URL}/payments/${id}/receipt.pdf`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok || !res.body) return NextResponse.json({ message: "Receipt not available" }, { status: res.status === 404 ? 404 : 502 });
  return new NextResponse(res.body, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="rentcreeb-receipt-${id.slice(0, 8)}.pdf"` },
  });
}
