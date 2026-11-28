"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { api } from "@/lib/backend";

/**
 * Professional details: the same profile fields the app edits (Settings → Personal info for agents):
 * agency / company name, licence number, location and bio. Experience and specialisations are extra details shown
 * on the website's agent directory (kept in profiles.professional).
 */
export type ProfessionalDetails = {
  agencyName: string; licenseNumber: string; location: string; bio: string;
  experience: string; specializations: string[];
  role: string; verified: boolean; rating: number | null; ratingCount: number; userId: string;
};

export async function getProfessionalDetails(): Promise<{ success: true; data: ProfessionalDetails } | { success: false; message: string }> {
  try {
    const { profile: p } = await api<{ profile: any }>("/users/me", { auth: "required" });
    const pro = p.professional ?? {};
    return {
      success: true,
      data: {
        agencyName: p.agency_name ?? pro.agency ?? "", licenseNumber: p.license_number ?? "", location: p.location ?? pro.address ?? "",
        bio: p.bio ?? pro.bio ?? "", experience: pro.experience ?? "",
        specializations: Array.isArray(pro.specializations) ? pro.specializations : pro.specialization ? [pro.specialization] : [],
        role: p.role, verified: !!p.nin_verified, rating: p.rating_avg ?? null, ratingCount: Number(p.rating_count ?? 0), userId: p.id,
      },
    };
  } catch (e) {
    return { success: false, message: e instanceof Error ? e.message : "Could not load your details" };
  }
}

export async function saveProfessionalDetails(d: Omit<ProfessionalDetails, "role" | "verified" | "rating" | "ratingCount" | "userId">) {
  try {
    if (d.bio.length > 300) throw new Error("Keep your bio under 300 characters");
    await api("/users/me", {
      method: "PATCH",
      body: {
        agencyName: d.agencyName.trim() || null, licenseNumber: d.licenseNumber.trim() || null, location: d.location.trim() || null, bio: d.bio.trim(),
        // Only these extras are kept; anything else the old website stored here (e.g. an address) is dropped.
        professional: { experience: d.experience || null, specializations: d.specializations.slice(0, 5) },
      },
      auth: "required",
    });
    revalidatePath(Routes.dashboard["professional tools"]["professional details"]);
    revalidatePath(Routes.agents);
    return { success: true as const, message: "Professional details saved" };
  } catch (e) {
    return { success: false as const, message: e instanceof Error ? e.message : "Could not save your details" };
  }
}
