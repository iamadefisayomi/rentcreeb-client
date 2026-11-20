"use server";

import { errorMessage } from "@/constants";
import { socialAllowedKeys, SocialsType } from "@/sections/dashboard/formSchemas";
import { extractAllowedKeys } from "@/utils/extractAllowedKeys";
import { api } from "@/lib/backend";

/** Social links are stored on the RentCreeb profile (profiles.socials). */
export async function updateSocial(payload: SocialsType) {
  try {
    const getKeys = await extractAllowedKeys<SocialsType>(payload, socialAllowedKeys);
    if (!getKeys.success && getKeys.message) throw new Error(getKeys.message);
    const socials = Object.fromEntries(Object.entries(getKeys.data ?? {}).map(([k, v]) => [k, v == null ? "" : String(v)]));
    await api("/users/me", { method: "PATCH", body: { socials }, auth: "required" });
    return { success: true, message: null, data: null };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

export async function getSocial() {
  try {
    const { profile } = await api("/users/me", { auth: "required" });
    return { success: true, message: null, data: { userId: profile.id, ...(profile.socials ?? {}) } };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}
