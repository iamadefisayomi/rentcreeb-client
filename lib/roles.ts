/**
 * The roles a person can hold on RentCreeb, as the backend defines them. The website shows and routes by these real
 * roles (no website-only "account types").
 */
export const PERMITTED_ROLES = ["tenant", "landlord", "agent", "estate_manager", "developer", "investor", "artisan"] as const;
export type Role = (typeof PERMITTED_ROLES)[number];

export const ROLE_LABEL: Record<string, string> = {
  tenant: "Tenant", landlord: "Landlord", agent: "Agent", estate_manager: "Estate manager", developer: "Developer", investor: "Investor", artisan: "Artisan",
  admin: "RentCreeb staff", admin_manager: "RentCreeb staff",
};
export const roleLabel = (role?: string | null) => (role ? ROLE_LABEL[role] ?? role.replace(/_/g, " ") : null);

/** Roles that list and manage properties (listing tools, received reviews, listing stats). */
export const LISTER_ROLES: string[] = ["agent", "landlord", "estate_manager"];
export const isLister = (role?: string | null) => !!role && LISTER_ROLES.includes(role);
/** Roles with a business on RentCreeb (campaigns, accounting, plans). */
export const BUSINESS_ROLES: string[] = ["agent", "landlord", "estate_manager", "developer", "artisan"];
export const isBusiness = (role?: string | null) => !!role && BUSINESS_ROLES.includes(role);
