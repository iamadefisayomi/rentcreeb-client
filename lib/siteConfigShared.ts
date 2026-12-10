/** Website settings shape shared by the server loader (lib/siteConfig.ts) and the client context (contexts/SiteConfig.tsx). */
export type SiteConfig = {
  announcement: { message: string; tone: "info" | "warning" | "success"; linkUrl?: string | null; linkLabel?: string | null } | null;
  waitlistPopup: boolean;
  hiddenPages: string[];
  contact: { email: string | null; phone: string | null; address: string | null };
  socials: Partial<Record<"instagram" | "x" | "facebook" | "linkedin" | "tiktok" | "youtube", string>>;
  iosUrl: string | null;
  androidUrl: string | null;
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  announcement: null, waitlistPopup: true, hiddenPages: [], contact: { email: null, phone: null, address: null }, socials: {}, iosUrl: null, androidUrl: null,
};

/** True when `href` points at a page an admin hid (or whose feature is switched off). */
export function isHiddenHref(href: string | undefined, hidden: string[]) {
  if (!href || !hidden.length) return false;
  const path = href.split(/[?#]/)[0];
  return hidden.some((p) => path === p || path.startsWith(`${p}/`));
}

