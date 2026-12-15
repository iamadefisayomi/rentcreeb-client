import { api, ApiError } from "@/lib/backend";

export type CareerRole = {
  id: string; title: string; team: string; location: string; type: string; workplace: string; salary?: string | null;
  summary: string; description: string; applyUrl: string | null; postedAt: string;
};

export type ApplicationView = {
  application: {
    roleTitle: string; roleOpen: boolean; roleId: string | null; name: string; email: string; appliedAt: string;
    stage: string; stageLabel: string; stageAbout: string; steps: { key: string; label: string }[];
    cvName: string | null; cvUrl: string | null; cvLink: string | null; closed: boolean; canWithdraw: boolean;
  };
  interviews: {
    id: string; title: string; scheduled_at: string; duration_min: number; mode: string; modeLabel: string; when: string;
    location: string | null; status: string; applicant_response: string; applicant_note: string | null;
  }[];
  offer: {
    title: string; salary: string; startDate: string; employmentType: string | null; benefits: string | null; message: string | null;
    expiresAt: string | null; letterUrl: string | null; letterName: string | null; status: string; sentAt: string; respondedAt: string | null; response: string | null;
  } | null;
  timeline: { id: string; kind: string; body: string | null; at: string; from: "you" | "rentcreeb"; files: { name: string; size: number; mime: string; url: string | null }[] }[];
};

/**
 * Open roles from the admin dashboard (Hiring → Open roles), via backend GET /web/careers. Cached for a minute
 * (anyone can see them, signed in or not). Backend unreachable → no roles (the page offers a general application).
 */
export async function getOpenRoles(): Promise<CareerRole[]> {
  try {
    const { roles } = await api<{ roles: CareerRole[] }>("/web/careers", { revalidate: 60 });
    return Array.isArray(roles) ? roles.filter((x) => x && typeof x.id === "string" && typeof x.title === "string") : [];
  } catch {
    return [];
  }
}

/** One open role, or null when it is closed / unknown. Other failures throw (the page shows its retry screen). */
export async function getRole(id: string): Promise<CareerRole | null> {
  if (!/^[\w-]{6,60}$/.test(id)) return null;
  try {
    return (await api<{ role: CareerRole }>(`/web/careers/roles/${encodeURIComponent(id)}`, { revalidate: 60 })).role;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** The applicant's own application, by the private link in their emails. Null when the link is not valid. */
export async function getApplication(token: string): Promise<ApplicationView | null> {
  if (!/^[\w-]{30,60}$/.test(token)) return null;
  try {
    return await api<ApplicationView>(`/web/careers/applications/${encodeURIComponent(token)}`, { auth: "none" });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
