"use server";

import { revalidatePath } from "next/cache";
import Routes from "@/Routes";
import { errorMessage } from "@/constants";
import { professionalDetailKeys, ProfessionalDetailType } from "@/sections/dashboard/formSchemas";
import { extractAllowedKeys } from "@/utils/extractAllowedKeys";
import { api } from "@/lib/backend";

/** Professional details are stored on the RentCreeb profile (profiles.professional). */
export async function updateProfessionalDetail(payload: Partial<ProfessionalDetailType>) {
  try {
    const getKeys = await extractAllowedKeys<ProfessionalDetailType>(payload, professionalDetailKeys);
    if (!getKeys.success && getKeys.message) throw new Error(getKeys.message);
    const { profile: current } = await api("/users/me", { auth: "required" });
    const professional = { ...(current.professional ?? {}), ...(getKeys.data ?? {}) };
    const { profile } = await api("/users/me", { method: "PATCH", body: { professional }, auth: "required" });
    revalidatePath(Routes.dashboard["professional tools"]["professional details"]);
    return { success: true, message: null, data: { userId: profile.id, ...(profile.professional ?? {}) } };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

export async function getProfessionalDetail() {
  try {
    const { profile } = await api("/users/me", { auth: "required" });
    const p = profile.professional ?? {};
    return { success: true, message: null, data: Object.keys(p).length ? { userId: profile.id, ...p } : null };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}
