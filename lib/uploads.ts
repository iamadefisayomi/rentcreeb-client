import { api } from "@/lib/backend";

/**
 * Photos go to the RentCreeb backend (POST /uploads → Bunny storage + CDN), the same place the app stores them.
 * The backend does the processing: `optimize` converts to WebP (max 1080px) and `watermark` adds the
 * "Posted on Rentcreeb" mark to listing photos. The website only checks the file and passes it on.
 */
export type Folder = "properties" | "avatars" | "chat" | "reports";
const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };

function fromBase64(base64: string): Blob {
  const m = /^data:(.+?);base64,(.+)$/.exec(base64);
  if (!m) throw new Error("Invalid image format");
  if (!ALLOWED.includes(m[1])) throw new Error(`Unsupported image type: ${m[1]}`);
  const bytes = Buffer.from(m[2], "base64");
  if (bytes.length > MAX_SIZE) throw new Error("Image exceeds the 8MB limit");
  return new Blob([new Uint8Array(bytes)], { type: m[1] });
}

function toBlob(input: string | File | Blob): Blob {
  if (typeof input === "string") return fromBase64(input);
  if (input.size > MAX_SIZE) throw new Error("Image exceeds the 8MB limit");
  if (input.type && !ALLOWED.includes(input.type)) throw new Error(`Unsupported image type: ${input.type}`);
  return input;
}

/** Upload images; returns CDN URLs in the same order. */
export async function uploadImages(inputs: (string | File | Blob)[], folder: Folder): Promise<string[]> {
  const blobs = inputs.map(toBlob);
  const query = `folder=${folder}&optimize=1${folder === "properties" ? "&watermark=1" : ""}`;
  const batches: Blob[][] = [];
  for (let i = 0; i < blobs.length; i += 10) batches.push(blobs.slice(i, i + 10));

  // Batches upload in parallel; results are put back in the original order.
  const results = await Promise.all(batches.map(async (batch, b) => {
    const form = new FormData();
    batch.forEach((blob, j) => form.append("files", blob, `photo-${b * 10 + j + 1}.${EXT[blob.type] ?? "jpg"}`));
    const { files } = await api<{ files: { url: string }[] }>(`/uploads?${query}`, { method: "POST", body: form, auth: "required" });
    return files.map((f) => f.url);
  }));
  return results.flat();
}
