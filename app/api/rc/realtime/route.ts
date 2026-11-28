import { NextResponse } from "next/server";
import { API_URL, getAccessToken } from "@/lib/backend";

/**
 * Supabase Realtime for the website's chat (the same live messages the app uses). Returns the project's public
 * Realtime URL + anon key (from the backend's /config) and the signed-in user's current access token, renewed here
 * when it is close to expiry. Row Level Security decides what the token may hear: only the user's own conversations.
 */
export const dynamic = "force-dynamic";

let config: { url: string; anonKey: string; at: number } | null = null;

async function realtimeConfig() {
  if (config && Date.now() - config.at < 60 * 60 * 1000) return config;
  const r = await fetch(`${API_URL}/config`, { cache: "no-store" }).catch(() => null);
  const j = r?.ok ? await r.json().catch(() => null) : null;
  if (!j?.realtime?.url || !j?.realtime?.anonKey) return null;
  config = { url: j.realtime.url, anonKey: j.realtime.anonKey, at: Date.now() };
  return config;
}

/** The token's expiry (seconds), read from the JWT payload. */
function expiryOf(token: string) {
  try { return Number(JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).exp) || null; } catch { return null; }
}

export async function GET() {
  const [cfg, token] = await Promise.all([realtimeConfig(), getAccessToken()]);
  if (!token) return NextResponse.json({ message: "Login to continue" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  if (!cfg) return NextResponse.json({ message: "Realtime is not available" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ url: cfg.url, anonKey: cfg.anonKey, token, expiresAt: expiryOf(token) }, { headers: { "Cache-Control": "no-store" } });
}
