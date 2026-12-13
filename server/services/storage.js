import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../utils/http.js";

export const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "uploads");

// The client-supplied MIME type can be faked, so check the file's first bytes.
function extensionOf(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  throw new AppError(400, "One of the files is not a valid image");
}

export async function saveImages(files = []) {
  const checked = files.map((f) => ({ buffer: f.buffer, ext: extensionOf(f.buffer) }));
  return Promise.all(checked.map(async ({ buffer, ext }) => {
    if (process.env.CLOUDINARY_URL) {
      return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream({ folder: "campusfix" }, (err, r) =>
          err ? reject(new AppError(502, "Image upload failed. Please try again")) : resolve(r.secure_url)).end(buffer);
      });
    }
    await mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    await writeFile(path.join(UPLOAD_DIR, name), buffer);
    return `/api/uploads/${name}`;
  }));
}
