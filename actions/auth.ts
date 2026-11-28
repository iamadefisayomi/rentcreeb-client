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

