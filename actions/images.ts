"use server";

import { errorMessage } from "@/constants";
import { uploadImages } from "@/lib/uploads";

/** Profile photo upload (base64 data URL) to RentCreeb storage through the backend. Listing photos: actions/listings.ts. */
export async function uploadSingleImage(base64: string) {
  try {
    const [url] = await uploadImages([base64], "avatars");
    return { success: true, message: "Image uploaded successfully", data: { id: url, url, thumbnail: url } };
  } catch (err: any) {
    return errorMessage(err.message || "Image upload failed");
  }
}

/** A replaced profile photo is simply no longer referenced; nothing to delete here. */
export async function deleteSingleImage(_fileId: string) {
  return { success: true, message: "Image removed", data: null };
}
