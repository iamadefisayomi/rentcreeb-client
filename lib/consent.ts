/**
 * Cookie / tracking consent on rentcreeb.com (Nigeria Data Protection Act 2023, s.26; NDPC GAID on cookies).
 * Strictly necessary storage (sign-in, security, settings) needs no consent. Analytics, personalisation and marketing
 * run only after a clear yes, saved in this browser with the date and the policy version it was given under.
 * Changing it fires `rc:consent`, so trackers can start (or stop) without a reload.
 */
export type ConsentChoice = { analytics: boolean; personalisation: boolean; marketing: boolean };
export type StoredConsent = ConsentChoice & { at: string; v: string };

export const CONSENT_VERSION = "2026-12-16";
const KEY = "rc_consent";
export const NONE: ConsentChoice = { analytics: false, personalisation: false, marketing: false };
export const ALL: ConsentChoice = { analytics: true, personalisation: true, marketing: true };

export function readConsent(): StoredConsent | null {
  if (typeof window === "undefined") return null;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null");
    // A choice made under an older policy is asked again.
    return c && c.v === CONSENT_VERSION && typeof c.analytics === "boolean" ? c : null;
  } catch { return null; }
}
export const hasConsent = (k: keyof ConsentChoice) => readConsent()?.[k] === true;

export function saveConsent(c: ConsentChoice) {
  const stored: StoredConsent = { ...c, at: new Date().toISOString(), v: CONSENT_VERSION };
  try { localStorage.setItem(KEY, JSON.stringify(stored)); } catch { /* private mode: asked again next visit */ }
  if (!c.analytics) {
    // Withdrawn: forget the analytics IDs too.
    try { localStorage.removeItem("rc_vid"); localStorage.removeItem("rc_sess"); } catch { /* ignore */ }
  }
  window.dispatchEvent(new CustomEvent("rc:consent", { detail: stored }));
  return stored;
}

/** Opens the cookie banner's settings (the footer's "Cookie settings" link). */
export const openCookieSettings = () => window.dispatchEvent(new Event("rc:cookie-settings"));
