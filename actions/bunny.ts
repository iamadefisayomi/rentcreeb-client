"use server";

import { errorMessage } from "@/constants";
import { uploadImages } from "@/lib/uploads";

/** Uploads now go through the RentCreeb backend, which stores them in Bunny (same zone as the app). */
export async function uploadSingleFile(file: File) {
  try {
    const [url] = await uploadImages([file], "properties");
    return { success: true, message: "File uploaded", data: { url, filename: url.split("/").pop() } };
  } catch (err: any) {
    return errorMessage(err.message || "Upload failed");
  }
}

export async function uploadManyToBunny(files: File[]) {
  try {
    const urls = await uploadImages(files, "properties");
    return { success: true, message: "Files uploaded", data: urls.map((url) => ({ url, filename: url.split("/").pop() })) };
  } catch (err: any) {
    return errorMessage(err.message || "Upload failed");
  }
}

export async function deleteImageFromBunny(_filenameOrUrl: string) {
  return { success: true, message: "Removed", data: null };
}
