/**
 * Records a custom analytics event (first-party; see components/SiteAnalytics.tsx). Safe to call anywhere on the
 * client; does nothing on the server, when the visitor opted out (Do Not Track / Global Privacy Control), or before
 * the tracker has loaded. Never pass personal data (names, emails, phone numbers) in props.
 */
export type TrackProps = Record<string, string | number | boolean | null>;
export function track(name: string, props: TrackProps = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("rc:track", { detail: { name, props } }));
}
