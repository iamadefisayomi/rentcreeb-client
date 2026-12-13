import Routes from "@/Routes";
import { isHiddenHref, useSiteConfig } from "@/contexts/SiteConfig";
import { useAuth } from "@/hooks/useAuth";

export type NavItem = { title: string; href?: string; menu?: Record<string, { label: string; href: string }> };

const R = Routes.dashboard;

/** Signed-out visitors: the marketing site. */
export const navConfig: NavItem[] = [
  { title: "Home", href: Routes.home },
  { title: "About Us", href: Routes.aboutUs },
  {
    title: "Listings",
    menu: {
      buy: { label: "For Sale", href: Routes.buy },
      rent: { label: "For Rent", href: Routes.rent },
      shortLet: { label: "Short Let", href: Routes.shortLet },
      coTenancy: { label: "Co-Tenancy", href: "/co-tenancy" },
      land: { label: "Land", href: Routes.land },
    },
  },
  { title: "Shortlets", href: Routes.shortLet },
  { title: "Services", href: Routes.services },
  { title: "RentKeepa", href: Routes.rentkeepa },
  { title: "Agents", href: Routes.agents },
  { title: "Artisans", href: "/artisans" },
  { title: "Contact", href: Routes.contact },
];

/* Signed-in people: only the pages their role uses day to day (the full list stays in the dashboard sidebar). */

const DASHBOARD: NavItem = { title: "Dashboard", href: R.home };
const FIND_HOME: NavItem = {
  title: "Find a home",
  menu: {
    rent: { label: "For Rent", href: Routes.rent },
    buy: { label: "For Sale", href: Routes.buy },
    stays: { label: "Short Let", href: Routes.shortLet },
    coTenancy: { label: "Co-Tenancy", href: "/co-tenancy" },
    map: { label: "Map search", href: Routes.map },
  },
};
const PROPERTIES: NavItem = {
  title: "Properties",
  menu: {
    mine: { label: "My properties", href: R["professional tools"]["my properties"] },
    add: { label: "Add a property", href: R["professional tools"]["add new properties"] },
    owner: { label: "Owner portal", href: "/dashboard/tools/owner" },
    hosting: { label: "Short-let hosting", href: "/dashboard/tools/shortlets" },
    promotions: { label: "Promotions", href: "/dashboard/tools/promotions" },
  },
};
const BUSINESS: NavItem = {
  title: "Business",
  menu: {
    campaigns: { label: "Campaigns", href: "/dashboard/tools/campaigns" },
    accounting: { label: "Accounting", href: "/dashboard/tools/accounting" },
    import: { label: "Import data", href: "/dashboard/tools/import" },
    assistant: { label: "Work assistant", href: "/dashboard/tools/assistant" },
  },
};
const TRANSACTIONS: NavItem = { title: "Payments", href: R.engagement.transactions };

const LISTER: NavItem[] = [
  DASHBOARD,
  PROPERTIES,
  { title: "Applications", href: "/dashboard/tools/applications" },
  TRANSACTIONS,
  BUSINESS,
  { title: "Artisans", href: "/artisans" },
];

const BY_ROLE: Record<string, NavItem[]> = {
  tenant: [
    DASHBOARD,
    FIND_HOME,
    { title: "RentKeepa", href: R.engagement.rentkeepa },
    { title: "Applications", href: "/dashboard/engagement/applications" },
    { title: "Saved", href: R.engagement.favourites },
    { title: "Repairs", href: "/dashboard/engagement/jobs" },
  ],
  landlord: LISTER,
  estate_manager: LISTER,
  agent: LISTER,
  developer: [
    DASHBOARD,
    BUSINESS,
    TRANSACTIONS,
    { title: "Plan & billing", href: R["professional tools"]["my plan"] },
    FIND_HOME,
  ],
  investor: [
    DASHBOARD,
    FIND_HOME,
    { title: "Saved", href: R.engagement.favourites },
    TRANSACTIONS,
    { title: "Yield calculator", href: "/tools/yield-calculator" },
  ],
  artisan: [
    DASHBOARD,
    { title: "Reviews", href: R.engagement.reviews },
    TRANSACTIONS,
    { title: "Plan & billing", href: R["professional tools"]["my plan"] },
    { title: "Business", menu: { campaigns: BUSINESS.menu!.campaigns, accounting: BUSINESS.menu!.accounting, assistant: BUSINESS.menu!.assistant } },
  ],
};
/** Staff, or an account whose role hasn't loaded: the shared essentials. */
const DEFAULT_SIGNED_IN: NavItem[] = [DASHBOARD, FIND_HOME, { title: "Saved", href: R.engagement.favourites }, TRANSACTIONS];

export const navForUser = (role?: string | null): NavItem[] => (role && BY_ROLE[role]) || DEFAULT_SIGNED_IN;

/**
 * The header menu: role-based when signed in, the marketing site otherwise. Pages an admin hid in the Control centre
 * (or whose feature is switched off) are left out, and empty dropdowns disappear.
 */
export function useVisibleNav(): NavItem[] {
  const { hiddenPages } = useSiteConfig();
  const { user } = useAuth();
  const items = user ? navForUser(user.role) : navConfig;
  return items
    .map((item) => {
      if (!item.menu) return isHiddenHref(item.href, hiddenPages) ? null : item;
      const menu = Object.fromEntries(Object.entries(item.menu).filter(([, m]) => !isHiddenHref(m.href, hiddenPages)));
      return Object.keys(menu).length ? { ...item, menu } : null;
    })
    .filter((x): x is NavItem => !!x);
}
