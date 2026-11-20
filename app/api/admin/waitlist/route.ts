import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { api } from "@/lib/backend";

/**
 * Admin → Waitlist. The waitlist now lives in the backend's mailing contacts (tag "waitlist"), so it can also be
 * emailed from the admin dashboard's Mailing section. Filters and counts are worked out here, as before.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession();
    if (!session?.user) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    if (session.user.role !== "admin") return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const role = searchParams.get("role")?.trim() || "";
    const state = searchParams.get("state")?.trim() || "";
    const page = Math.max(Number(searchParams.get("page")) || 1, 1);
    const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 20, 1), 100);

    const all: any[] = [];
    for (let p = 1; p <= 50; p++) {
      const { items, total } = await api("/web/admin/waitlist", { query: { page: p, limit: 200 }, auth: "required" });
      all.push(...items);
      if (all.length >= total || !items.length) break;
    }

    const matches = all.filter((u) =>
      (!search || [u.name, u.email, u.phone, u.city].some((v) => String(v ?? "").toLowerCase().includes(search))) &&
      (!role || u.iAm === role) &&
      (!state || u.state === state));
    const total = matches.length;
    const totalPages = Math.ceil(total / limit);
    const count = (iAm: string) => all.filter((u) => u.iAm === iAm).length;

    return NextResponse.json({
      success: true,
      stats: { total: all.length, landlords: count("landlord"), renters: count("renter / tenant"), artisans: count("artisan / service provider"), developers: count("property developer") },
      users: matches.slice((page - 1) * limit, page * limit),
      pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPreviousPage: page > 1 },
      states: [...new Set(all.map((u) => u.state).filter(Boolean))].sort(),
    });
  } catch (error) {
    console.error("Admin waitlist error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch waitlist." }, { status: 500 });
  }
}
