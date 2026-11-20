"use server";

import { errorMessage } from "@/constants";
import { auth } from "@/auth";

export async function getCurrentUser() {
  try {
    const session = await auth.api.getSession();
    return {
      success: true,
      data: session?.user as any,
      message: "",
    };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}

const requiredField = ["name", "email", "image", "phone", "emailVerified", "gender", "whatsapp", "username", "role"];
export async function getUserTrustScore() {
  try {
    const { success, message, data: user } = await getCurrentUser();
    if (!success && message) throw new Error(message);
    if (!user) throw new Error("Login to continue");
    let filled = 0;
    let total = 0;
    for (const field of requiredField) {
      total++;
      const val = (user as any)[field];
      if (field === "emailVerified") {
        if (val === true) filled++;
      } else if (val != null && val !== "") {
        filled++;
      }
    }
    return { success: true, data: { score: Math.round((filled / total) * 100) }, message: null };
  } catch (err: any) {
    return errorMessage(err.message);
  }
}
