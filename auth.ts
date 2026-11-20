import { cache } from "react";
import { api, getAccessToken } from "@/lib/backend";
import { toWebUser, type WebUser } from "@/lib/adapters";

/**
 * Sign-in now goes through the RentCreeb backend (Supabase Auth), shared with the mobile app.
 * `auth.api.getSession()` keeps the shape the pages already use: `{ user, session }` or null.
 */
export type WebSession = { user: WebUser; session: { token: string } };

const loadSession = cache(async (): Promise<WebSession | null> => {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    const { profile } = await api<{ profile: any }>("/users/me", { token });
    const user = toWebUser(profile);
    return user ? { user, session: { token } } : null;
  } catch {
    return null;
  }
});

export const auth = {
  api: {
    // `headers` is accepted for compatibility with the old better-auth call sites; cookies are read directly.
    getSession: async (_opts?: { headers?: unknown }) => loadSession(),
  },
};

/** Suggest a unique username from an email ("ada.obi-x7k2q"). */
export async function generateUsername(email: string): Promise<string> {
  const base = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "user";
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}
