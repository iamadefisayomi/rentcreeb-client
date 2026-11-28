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

/** Property photos (base64 data URLs or Files), uploaded in order. */
export async function uploadManyImages(images: (string | File)[]) {
  try {
    if (!Array.isArray(images) || images.length === 0) throw new Error("No images provided");
    const urls = await uploadImages(images, "properties");
    return { success: true, message: "Images uploaded successfully", data: urls.map((url) => ({ id: url, url, thumbnail: url })) };
  } catch (err: any) {
    return errorMessage(err.message || "Failed to upload images");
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
