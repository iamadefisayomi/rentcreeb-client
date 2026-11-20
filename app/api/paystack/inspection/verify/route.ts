import { NEXT_PUBLIC_BASE_URL } from "@/constants";
import { getCurrentUser } from "@/actions/auth";
import { verifyInspectionPayment } from "@/actions/subscription";
import { api } from "@/lib/backend";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const maxDuration = 60;

/**
 * Paystack returns here after an inspection payment. The backend confirms the payment and books the inspection
 * (the agent is notified and confirms it in the app or on the website); this page then shows the receipt.
 */
export async function GET(req: NextRequest) {
  try {
    const { data: user, success } = await getCurrentUser();
    if (!success || !user) throw new Error("Please sign in to see your booking");

    const { searchParams } = new URL(req.url);
    const reference = searchParams.get("reference") || searchParams.get("trxref") || "";
    const propertyId = searchParams.get("propertyId") || "";
    const inspectionDate = searchParams.get("date") || "";
    const inspectionTime = searchParams.get("time") || "";
    const userMessage = searchParams.get("message") || "";
    if (!reference || !propertyId) throw new Error("Missing reference or property ID");

    const { success: ok, data, message } = await verifyInspectionPayment(reference, propertyId);
    if (!ok || !data) throw new Error(message || "Payment verification failed");

    const { property, agent } = await api(`/properties/${encodeURIComponent(propertyId)}`);
    const agentName = [agent?.first_name, agent?.last_name].filter(Boolean).join(" ") || "the agent";

    const q = new URLSearchParams({
      reference: data.reference,
      paid_at: data.paid_at,
      // Your inspection code appears in your bookings once the agent confirms; you show it at the viewing.
      code: "Available after confirmation",
      propertyId: property.slug ?? property.id,
      property_title: property.title,
      date: inspectionDate,
      location: property.address,
      time: inspectionTime,
      message: userMessage,
      agent: agentName,
    });
    return NextResponse.redirect(`${NEXT_PUBLIC_BASE_URL}/inspection/successful?${q}`);
  } catch (err: any) {
    console.log(err.message);
    return NextResponse.redirect(`${NEXT_PUBLIC_BASE_URL}/inspection/successful?error=${encodeURIComponent(err?.message || "Unknown error")}`);
  }
}
