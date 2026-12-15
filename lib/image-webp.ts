import "server-only"

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

/**
 * Converts any uploaded image to WebP.
 * - logo: lossless (pixel-identical), at most 512px on the long side.
 * - letter: quality 90 (no visible loss), at most 2000px wide so the text stays sharp.
 * Never enlarges a smaller image.
 */
export async function toWebp(file: File, kind: "logo" | "letter"): Promise<Buffer> {
  if (!file.type.startsWith("image/")) throw new Error("Please upload an image file.")
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image is larger than 4 MB.")
  const sharp = (await import("sharp")).default // lazy: keeps the page alive if sharp fails to load
  const img = sharp(Buffer.from(await file.arrayBuffer())).rotate() // rotate() applies phone-camera orientation
  return kind === "logo"
    ? img.resize(512, 512, { fit: "inside", withoutEnlargement: true }).webp({ lossless: true, effort: 6 }).toBuffer()
    : img.resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 90, smartSubsample: true, effort: 6 }).toBuffer()
}
