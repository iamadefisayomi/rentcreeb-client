"use client";

import { RealtimeClient, type RealtimeChannel } from "@supabase/realtime-js";

/**
 * Supabase Realtime in the browser: the same live chat the app uses (see app/src/lib/realtime.ts).
 * The connection uses the signed-in user's access token (from /api/rc/realtime), so Row Level Security
 * only lets it hear that user's own conversations. Everything is best effort: when Realtime can't connect,
 * the chat store keeps polling.
 */
type Session = { url: string; anonKey: string; token: string; expiresAt: number | null };
type Status = "SUBSCRIBED" | "TIMED_OUT" | "CLOSED" | "CHANNEL_ERROR";
export type Unsub = () => void;

let client: RealtimeClient | null = null;
let starting: Promise<RealtimeClient | null> | null = null;
let lastToken: string | null = null;
let expiresAt = 0;
let renewTimer: ReturnType<typeof setTimeout> | null = null;

async function fetchSession(): Promise<Session | null> {
  try {
    const r = await fetch("/api/rc/realtime", { cache: "no-store", credentials: "same-origin" });
    return r.ok ? ((await r.json()) as Session) : null;
  } catch { return null; }
}

/** Keep Realtime on a live token: renew a minute before it expires (an expired token drops every channel). */
async function syncAuth(force = false): Promise<boolean> {
  if (!force && lastToken && expiresAt - 60 > Date.now() / 1000) return true;
  const s = await fetchSession();
  if (!s?.token) return false;
  expiresAt = s.expiresAt ?? Math.floor(Date.now() / 1000) + 3000;
  if (client && s.token !== lastToken) { lastToken = s.token; await client.setAuth(s.token); }
  scheduleRenew();
  return true;
}
function scheduleRenew() {
  if (renewTimer) clearTimeout(renewTimer);
  const ms = Math.max(30_000, (expiresAt - 90) * 1000 - Date.now());
  renewTimer = setTimeout(() => { void syncAuth(true); }, ms);
}
function onVisible() { if (document.visibilityState === "visible") void syncAuth(); }

export function getRealtime(): Promise<RealtimeClient | null> {
  if (client) return Promise.resolve(client);
  if (starting) return starting;
  starting = (async () => {
    const s = await fetchSession();
    if (!s?.token) return null;
    const c = new RealtimeClient(`${s.url.replace(/^http/, "ws").replace(/\/$/, "")}/realtime/v1`, {
      params: { apikey: s.anonKey, eventsPerSecond: 10 },
      heartbeatIntervalMs: 25_000,
    });
    client = c;
    lastToken = s.token;
    expiresAt = s.expiresAt ?? Math.floor(Date.now() / 1000) + 3000;
    await c.setAuth(s.token);
    c.connect();
    scheduleRenew();
    document.addEventListener("visibilitychange", onVisible);
    return c;
  })().catch(() => null).finally(() => { starting = null; });
  return starting;
}

/** Close the connection (sign-out / leaving the site). */
export function stopRealtime() {
  if (renewTimer) { clearTimeout(renewTimer); renewTimer = null; }
  if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
  const c = client; client = null; lastToken = null; expiresAt = 0;
  if (c) { c.removeAllChannels(); c.disconnect(); }
}

/** Build a channel once connected; returns an unsubscribe that works at any time. */
function open(make: (c: RealtimeClient) => RealtimeChannel, onStatus?: (ok: boolean) => void): Unsub {
  let ch: RealtimeChannel | null = null; let closed = false;
  getRealtime().then(async (c) => {
    if (!c || closed) { onStatus?.(false); return; }
    await syncAuth();
    if (closed) return;
    ch = make(c);
    ch.subscribe((s: Status) => onStatus?.(s === "SUBSCRIBED"));
  }).catch(() => onStatus?.(false));
  return () => { closed = true; if (ch && client) void client.removeChannel(ch); };
}

/** Every new message in any of my conversations (RLS limits it to mine): live chat list, badges and toasts. */
export function subscribeInbox(userId: string, onInsert: (m: any) => void, onStatus?: (ok: boolean) => void): Unsub {
  return open((c) => c.channel(`inbox:${userId}`)
    .on("postgres_changes" as any, { event: "INSERT", schema: "public", table: "messages" }, (p: any) => onInsert(p.new)), onStatus);
}

/** Read receipts (and edits) in one conversation. */
export function subscribeMessageUpdates(conversationId: string, onUpdate: (m: any) => void, onStatus?: (ok: boolean) => void): Unsub {
  return open((c) => c.channel(`messages:${conversationId}`)
    .on("postgres_changes" as any, { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (p: any) => onUpdate(p.new)), onStatus);
}

/**
 * Typing indicator over the PRIVATE broadcast channel "chat:<id>" (only the two people in the chat may join),
 * the same channel and payload as the app, so typing shows across app and website.
 */
export function typingChannel(conversationId: string, me: string, onTyping: (typing: boolean) => void, onStatus?: (ok: boolean) => void) {
  let channel: RealtimeChannel | null = null;
  const unsub = open((c) => {
    channel = c.channel(`chat:${conversationId}`, { config: { private: true, broadcast: { self: false } } })
      .on("broadcast", { event: "typing" }, (p: any) => { if (p?.payload?.userId !== me) onTyping(!!p?.payload?.typing); });
    return channel;
  }, onStatus);
  const send = (typing: boolean) => { channel?.send({ type: "broadcast", event: "typing", payload: { userId: me, typing } }).catch(() => {}); };
  return { send, unsubscribe: () => { channel = null; unsub(); } };
}
