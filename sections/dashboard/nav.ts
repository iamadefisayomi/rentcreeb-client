import {
  Sparkles, Calculator, Upload, Send, BadgeCheck, BedDouble, Megaphone, Users, Gift, Wrench, Hammer, Bell, CalendarDays, Briefcase, PlusCircle, Building2, CreditCard, Heart, KeyRound, LayoutDashboard, MessageSquare, PiggyBank, Receipt, Share2, ShieldCheck, Star, UserRound,
  type LucideIcon,
} from "lucide-react";
import Routes from "@/Routes";
import { BUSINESS_ROLES, LISTER_ROLES } from "@/lib/roles";

/**
 * Dashboard navigation (desktop sidebar and mobile menu). `roles` on a group or item: the backend roles that see it
 * (tenant, landlord, agent, estate_manager, developer, investor, artisan). No `roles` = everyone signed in.
 */
export type DashboardNavItem = { label: string; href: string; icon: LucideIcon; /** Only these backend roles. */ roles?: string[] };
export type DashboardNavGroup = { title: string; items: DashboardNavItem[]; roles?: string[] };

const R = Routes.dashboard;

export const DASHBOARD_NAV: DashboardNavGroup[] = [
  { title: "Overview", items: [{ label: "Dashboard", href: R.home, icon: LayoutDashboard }] },
  {
    title: "Account",
    items: [
      { label: "Profile", href: R["account management"]["account information"], icon: UserRound },
      { label: "Verification", href: R["account management"].verification, icon: BadgeCheck },
      { label: "Social profiles", href: R["account management"]["social profile"], icon: Share2 },
      { label: "Password & security", href: R["account management"].password, icon: KeyRound },
      { label: "Privacy & data", href: "/dashboard/account/privacy", icon: ShieldCheck },
      { label: "Team", href: "/dashboard/tools/team", icon: Users },
      { label: "Refer & earn", href: "/dashboard/engagement/refer", icon: Gift },
      { label: "Offers & deals", href: "/dashboard/engagement/deals", icon: Briefcase },
      { label: "My purchases", href: "/dashboard/engagement/purchases", icon: Building2 },
      { label: "My jobs", href: "/dashboard/engagement/jobs", icon: Wrench },
      { label: "Hire an artisan", href: "/artisans", icon: Hammer },
      // Developers, investors and artisans have plans too (listers find theirs under Professional tools).
      { label: "Plan & billing", href: R["professional tools"]["my plan"], icon: CreditCard, roles: ["developer", "investor", "artisan"] },
    ],
  },
  {
    title: "Renting",
    roles: ["tenant"],
    items: [
      { label: "My applications", href: "/dashboard/engagement/applications", icon: Briefcase },
      { label: "RentKeepa", href: R.engagement.rentkeepa, icon: PiggyBank },
    ],
  },
  {
    title: "Shortlets",
    items: [
      { label: "My stays", href: "/dashboard/engagement/stays", icon: BedDouble },
      { label: "Hosting", href: "/dashboard/tools/shortlets", icon: CalendarDays, roles: LISTER_ROLES },
    ],
  },
  {
    title: "Professional tools",
    roles: LISTER_ROLES,
    items: [
      { label: "My properties", href: R["professional tools"]["my properties"], icon: Building2 },
      { label: "Rental applications", href: "/dashboard/tools/applications", icon: Users },
      { label: "Owner portal", href: "/dashboard/tools/owner", icon: BadgeCheck },
      { label: "Add a property", href: R["professional tools"]["add new properties"], icon: PlusCircle },
      { label: "Professional details", href: R["professional tools"]["professional details"], icon: Briefcase },
      { label: "Plan & billing", href: R["professional tools"]["my plan"], icon: CreditCard },
      { label: "My promotions", href: "/dashboard/tools/promotions", icon: Megaphone },
    ],
  },
  {
    title: "Business tools",
    items: [
      { label: "Work assistant", href: "/dashboard/tools/assistant", icon: Sparkles },
      { label: "Campaigns", href: "/dashboard/tools/campaigns", icon: Send, roles: BUSINESS_ROLES },
      { label: "Accounting", href: "/dashboard/tools/accounting", icon: Calculator, roles: BUSINESS_ROLES },
      { label: "Import data", href: "/dashboard/tools/import", icon: Upload, roles: ["landlord", "estate_manager", "agent", "developer"] },
    ],
  },
  {
    title: "Activity",
    items: [
      { label: "Messages", href: R.engagement.message, icon: MessageSquare },
      { label: "Complaints", href: "/dashboard/engagement/complaints", icon: Bell },
      { label: "Transactions", href: R.engagement.transactions, icon: Receipt },
      { label: "Reviews", href: R.engagement.reviews, icon: Star },
      { label: "Saved homes", href: R.engagement.favourites, icon: Heart },
    ],
  },
  { title: "Settings", items: [{ label: "Notifications", href: R.settings["alarm & nofitications"], icon: Bell }] },
];

/** Groups and items visible to a role (no role yet = shared items only). */
export function navFor(role?: string | null): DashboardNavGroup[] {
  const ok = (roles?: string[]) => !roles || (!!role && roles.includes(role));
  return DASHBOARD_NAV.filter((g) => ok(g.roles)).map((g) => ({ ...g, items: g.items.filter((i) => ok(i.roles)) })).filter((g) => g.items.length);
}

/** Item that matches the current path (longest match wins, so /dashboard does not swallow every page). */
export function activeItem(pathname: string, groups = DASHBOARD_NAV): DashboardNavItem | null {
  let best: DashboardNavItem | null = null;
  for (const g of groups) for (const i of g.items) {
    const match = pathname === i.href || (i.href !== "/dashboard" && pathname.startsWith(i.href + "/"));
    if (match && (!best || i.href.length > best.href.length)) best = i;
  }
  return best;
}
