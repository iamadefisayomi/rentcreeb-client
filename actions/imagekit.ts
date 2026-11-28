"use server";

import { errorMessage } from "@/constants";
import { uploadImages } from "@/lib/uploads";

/**
 * Image uploads (the file kept its old name so imports did not change). Images now go to RentCreeb's Bunny storage
 * through the backend instead of ImageKit.
 */

/** Profile photo (base64 data URL). */
export async function uploadSingleImage(base64: string) {
  try {
    const [url] = await uploadImages([base64], "avatars");
    return { success: true, message: "Image uploaded successfully", data: { id: url, url, thumbnail: url } };
  } catch (err: any) {
    return errorMessage(err.message || "Image upload failed");
  }
}

/**
 * Old photos are not deleted from here: listing photos are removed through the listing (the backend deletes them
 * from storage), and a replaced profile photo is simply no longer referenced.
 */
export async function deleteSingleImage(_fileId: string) {
  return { success: true, message: "Image removed", data: null };
}

export async function deleteManyImages(fileIds: string[]) {
  return { success: true, message: "Images removed", data: fileIds };
}

/** ImageKit clean-up job: nothing to clean any more. */
export async function sanitizeImageKitStorage() {
  return { success: true, message: "Images are stored on RentCreeb storage; nothing to clean up.", data: { deleted: 0 } };
}
