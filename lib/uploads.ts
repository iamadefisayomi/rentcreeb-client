import fs from "fs";
import path from "path";
import sharp from "sharp";
import { api } from "@/lib/backend";
import { convertToWebp } from "@/lib/image-utils";

/**
 * Photos go to the RentCreeb backend (POST /uploads → Bunny storage + CDN), the same place the app stores them.
 * Property photos keep the website's watermark; everything is converted to WebP (max 1080px wide) first.
 */
export type Folder = "properties" | "avatars" | "chat" | "reports";
const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export function parseBase64(base64: string) {
  const m = /^data:(.+?);base64,(.+)$/.exec(base64);
  if (!m) throw new Error("Invalid image format");
  if (!ALLOWED.includes(m[1])) throw new Error(`Unsupported image type: ${m[1]}`);
  const buffer = Buffer.from(m[2], "base64");
  if (buffer.length > MAX_SIZE) throw new Error("Image exceeds the 8MB limit");
  return buffer;
}

const logoPath = path.join(process.cwd(), "public", "rentcreeb-watermark.png");
async function addWatermark(buffer: Buffer) {
  const image = sharp(buffer);
  const { width = 800, height = 600 } = await image.metadata();
  if (width < 300 || height < 300 || !fs.existsSync(logoPath)) return buffer;
  const logo = await sharp(fs.readFileSync(logoPath)).resize({ width: Math.round(width * 0.35) }).png().toBuffer();
  const fontSize = Math.round(width * 0.04);
  const svg = `<svg width="${width}" height="${height}"><defs><filter id="s"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="black" flood-opacity="0.5"/></filter></defs>
    <text x="50%" y="60%" text-anchor="middle" font-size="${fontSize}" font-family="Poppins, Arial, sans-serif" fill="white" opacity="0.35" filter="url(#s)" font-weight="600">Posted on Rentcreeb</text></svg>`;
  return image.composite([{ input: await sharp(logo).ensureAlpha(0.25).toBuffer(), gravity: "center" }, { input: Buffer.from(svg), top: 0, left: 0 }]).toBuffer();
}

export async function toBuffer(input: string | File | Blob): Promise<Buffer> {
  if (typeof input === "string") return parseBase64(input);
  if (input.size > MAX_SIZE) throw new Error("Image exceeds the 8MB limit");
  return Buffer.from(await input.arrayBuffer());
}

/** Upload images; returns CDN URLs in the same order. */
export async function uploadImages(inputs: (string | File | Blob)[], folder: Folder): Promise<string[]> {
  const prepared = await Promise.all(inputs.map(async (inp) => {
    const raw = await toBuffer(inp);
    const marked = folder === "properties" ? await addWatermark(raw) : raw;
    return convertToWebp(marked);
  }));
  const urls: string[] = [];
  for (let i = 0; i < prepared.length; i += 10) {
    const form = new FormData();
    prepared.slice(i, i + 10).forEach((buf, j) => form.append("files", new Blob([new Uint8Array(buf)], { type: "image/webp" }), `photo-${i + j + 1}.webp`));
    const { files } = await api<{ files: { url: string }[] }>(`/uploads?folder=${folder}`, { method: "POST", body: form, auth: "required" });
    urls.push(...files.map((f) => f.url));
  }
  return urls;
}
