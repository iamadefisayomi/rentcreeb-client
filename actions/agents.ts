"use server";

import { api, ApiError, isNotFound, publicApi } from "@/lib/backend";
import { toWebProperty } from "@/lib/adapters";

/** Find an agent: the backend's public agent directory (/users/agents) and public profiles (/users/:id). */
export type Agent = {
  id: string; name: string; role: "agent" | "estate_manager" | "landlord"; avatar: string | null; bio: string | null;
  agency: string | null; license: string | null; location: string | null; verified: boolean;
  rating: number | null; ratingCount: number; listingsCount: number; since: string;
  experience: string | null; specializations: string[]; responseTime?: string | null;
};

const toAgent = (p: any): Agent => ({
  id: p.id, name: [p.first_name, p.last_name].filter(Boolean).join(" ") || "RentCreeb agent", role: p.role, avatar: p.avatar_url ?? null,
  bio: p.bio ?? null, agency: p.agency_name ?? null, license: p.license_number ?? null, location: p.location ?? null, verified: !!p.nin_verified,
  rating: p.rating_avg != null ? Number(p.rating_avg) : null, ratingCount: Number(p.rating_count ?? 0), listingsCount: Number(p.listingsCount ?? 0),
  since: p.created_at, experience: p.professional?.experience ?? null, specializations: p.professional?.specializations ?? [],
  responseTime: typeof p.responseTime === "string" ? p.responseTime : p.responseTime?.label ?? null,
});

export async function findAgents(f: { q?: string; location?: string; role?: string; verified?: boolean; page?: number }) {
  try {
    const out = await api<{ agents: any[]; total: number; page: number; limit: number }>("/users/agents", {
      query: { q: f.q, location: f.location, role: f.role || undefined, verified: f.verified ? "true" : undefined, page: f.page ?? 1, limit: 24 },
      revalidate: 60,
    });
    return { success: true as const, data: { agents: out.agents.map(toAgent), total: out.total, page: out.page, pages: Math.max(1, Math.ceil(out.total / out.limit)) } };
  } catch (e) {
    return { success: false as const, message: e instanceof Error ? e.message : "Could not load agents" };
  }
}

/** One agent with their live listings and reviews. */
export async function getAgentProfile(idOrSlug: string) {
  try {
    // Share links use the agent's slug (/agents/tunde-bello); older links use the user id.
    let id = idOrSlug;
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      if (!/^[a-z0-9-]{2,80}$/i.test(id)) return { success: false as const, notFound: true, message: "Agent not found" };
      const hit = await publicApi<{ id: string }>(`/agent/by-slug/${encodeURIComponent(id)}`, { revalidate: 60 }); // 404 → caught below as not found
      if (!hit?.id) return { success: false as const, notFound: true, message: "Agent not found" };
      id = hit.id;
    }
    // Professional layer (migration 052): level, badges, specialisations, category ratings. Absent before the migration.
    const proP = api<any>(`/agent/${id}/public`, { revalidate: 60 }).catch(() => null);
    const [{ profile }, listings, reviews] = await Promise.all([
      publicApi<{ profile: any }>(`/users/${id}`, { revalidate: 60 }),
      api<{ properties: any[] }>("/properties", { query: { owner: id, limit: 24, withOwner: true }, revalidate: 60 }).catch(() => ({ properties: [] })),
      api<{ reviews: any[]; summary: any }>(`/reviews/agent/${id}`, { query: { limit: 10 }, revalidate: 60 }).catch(() => ({ reviews: [], summary: null })),
    ]);
    if (!profile || ![profile.role, ...((profile.roles as string[] | undefined) ?? [])].some((r) => ["agent", "estate_manager", "landlord"].includes(r))) return { success: false as const, notFound: true, message: "Agent not found" };
    return {
      success: true as const,
      data: {
        agent: { ...toAgent(profile), listingsCount: listings.properties.length },
        listings: listings.properties.map((p) => toWebProperty(p, p.owner)).filter(Boolean),
        reviews: (reviews.reviews ?? []).map((r: any) => ({
          id: r.id, rating: Number(r.rating), comment: r.comment ?? "", date: r.created_at, reply: r.reply ?? null,
          name: [r.reviewer?.first_name, r.reviewer?.last_name ? `${String(r.reviewer.last_name)[0]}.` : ""].filter(Boolean).join(" ") || "Tenant",
          avatar: r.reviewer?.avatar_url ?? null,
        })),
        summary: reviews.summary ? { count: Number(reviews.summary.total ?? 0), average: Number(reviews.summary.average ?? 0) } : null,
        pro: (await proP) as null | { agent: any; badges: { key: string; label: string }[]; specializations: any[]; ratingDetail: Record<string, number | null>; verifiedCredentials: any[]; awards: any[] },
      },
    };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { success: false as const, notFound: true, message: "Agent not found" };
    return { success: false as const, notFound: false, message: e instanceof Error ? e.message : "Could not load this agent" };
  }
}
