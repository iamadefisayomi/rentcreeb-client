"use server";

import { api } from "@/lib/backend";

/**
 * Emails are sent by the RentCreeb backend now; the website no longer has a mail server or SMTP password.
 *
 * This keeps the old signature for the contact form, but it is not a general "send any email" endpoint (that would
 * let anyone send mail as RentCreeb). The message to the RentCreeb inbox goes through the backend's contact form,
 * which also sends the sender their "we got your message" confirmation, so that second call is a no-op here.
 * Waitlist, sign-up, password and inspection emails are sent by the backend when those things happen.
 */
const TEAM_INBOX = "enquiry@rentcreeb.com";

export async function sendEmail({
  to,
  subject,
  template,
  data,
}: {
  to: string;
  subject: string;
  template: "generic" | "inspection" | "newMessage" | "waitlist" | null | undefined;
  data: any;
}) {
  try {
    if (String(to).trim().toLowerCase() === TEAM_INBOX && (!template || template === "generic") && data?.email && data?.message) {
      await api("/web/contact", {
        body: { name: data.name ?? "Website visitor", email: data.email, message: data.message, subject, desiredDate: data.desiredDate || undefined, desiredTime: data.desiredTime || undefined },
        auth: "none",
      });
    }
    return { success: true, message: "", data: null };
  } catch (err: any) {
    return { success: false, message: err?.message || "Could not send the message", data: null };
  }
}
