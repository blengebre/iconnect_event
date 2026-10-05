import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import sharp from "sharp";
import { put } from "@vercel/blob";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const BLOB_SETUP_ERROR = "Image storage is not configured. Connect a Vercel Blob store to this project and set its BLOB_READ_WRITE_TOKEN environment variable, then redeploy.";

/** Stores an uploaded image (resized, re-encoded as JPEG) and returns its public URL. */
export async function saveImage(file: File, kind: "avatar" | "cover"): Promise<string | null> {
  if (!file || file.size === 0) return null;
  if (file.size > 12 * 1024 * 1024) throw new Error("Image is too large (max 12 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  const name = `${kind}-${Date.now()}-${randomBytes(4).toString("hex")}.jpg`;
  const pipeline = sharp(buf).rotate();
  const out = kind === "avatar"
    ? await pipeline.resize(512, 512, { fit: "cover" }).jpeg({ quality: 85 }).toBuffer()
    : await pipeline.resize(1800, 1013, { fit: "cover", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken && !blobToken.includes("YOUR_TOKEN")) {
    const blob = await put(name, out, { access: "public", contentType: "image/jpeg" });
    return blob.url;
  }
  if (process.env.VERCEL) throw new Error(BLOB_SETUP_ERROR);
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), out);
  return `/uploads/${name}`;
}
