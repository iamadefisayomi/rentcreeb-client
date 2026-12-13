"use server";

import { api } from "@/lib/backend";

/**
 * Contact Us form. The backend emails the message to the RentCreeb team inbox and sends the visitor a
 * "we got your message" reply (the website itself sends no email).
 */
export async function submitContactForm(b: { name: string; email: string; message: string; subject?: string; phone?: string; desiredDate?: string; desiredTime?: string }) {
  try {
    await api("/web/contact", {
      body: {
        name: b.name?.trim() || "Website visitor", email: b.email, message: b.message,
        subject: b.subject || `New message from ${b.name}`,
        phone: b.phone?.trim() || undefined, desiredDate: b.desiredDate || undefined, desiredTime: b.desiredTime || undefined,
      },
      auth: "none",
    });
    return { success: true as const, message: "Message sent. We'll get back to you soon." };
  } catch (err) {
    return { success: false as const, message: err instanceof Error ? err.message : "Could not send the message" };
  }
}
