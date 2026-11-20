"use server";

import { api, ApiError } from "@/lib/backend";

/**
 * The waitlist is kept in the backend's mailing contacts (tag "waitlist"), so the admin dashboard can email it.
 * The backend also sends the welcome email and the note to the RentCreeb inbox.
 */
export async function joinWaitlist(data: any) {
  try {
    const { data: saved } = await api("/web/waitlist", {
      body: {
        name: data.name, email: String(data.email ?? "").toLowerCase(), phone: data.phone ?? "", state: data.state, lga: data.lga, city: data.city,
        interest: Array.isArray(data.interest) ? data.interest : [], iAm: data.iAm ?? "", message: data.message ?? "", source: data.source ?? "website",
      },
      auth: "none",
    });
    return { success: true, data: saved };
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) return { success: false, message: "This email has already joined the waitlist." };
    return { success: false, message: err instanceof Error ? err.message : "Could not join the waitlist. Please try again." };
  }
}
