import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const MAX_WATERMARK_SIDE = 2400;

/**
 * Marca de agua de las fotos de producto: muy tenue (6 %) para no tapar los detalles del equipo,
 * pero aún visible si se mira la foto con atención. Se graba al subir la foto.
 */
export const PRODUCT_WATERMARK = { scale: 0.98, opacity: 0.06, logo: "product" } as const;

export const ALLOWED_IMAGE_MIME =new Set(["image/jpeg", "image/jpg", "image/png", "image/avif", "image/webp"]);

export const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/avif": ".avif",
  "image/webp": ".webp",
};

export function privateOriginalsDir(scope: "uploads" | "clientes") {
  const envName = scope === "uploads" ? "ORIGINAL_UPLOAD_DIR" : "CLIENT_ORIGINAL_UPLOAD_DIR";
  return process.env[envName] || path.join(process.cwd(), "storage", scope, "originals");
}

export async function resolveWatermarkLogo(preference: "product" | "client" = "client") {
  const publicDir = path.join(process.cwd(), "public");
  const candidates =
    preference === "product"
      ? [
          path.join(publicDir, "logo.png"),
          path.join(publicDir, "clientes-logo.png"),
          path.join(publicDir, "clientes", "Logo.png"),
          path.join(publicDir, "clientes", "logo.png"),
        ]
      : [
          path.join(publicDir, "clientes-logo.png"),
          path.join(publicDir, "clientes", "Logo.png"),
          path.join(publicDir, "clientes", "logo.png"),
          path.join(publicDir, "logo.png"),
        ];
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {}
  }
  return path.join(publicDir, "logo.png");
}

async function withOpacity(input: Buffer, opacity: number) {
  const meta = await sharp(input).metadata();
  const width = meta.width || 1;
  const height = meta.height || 1;
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  let maxAlpha = 0;
  for (let i = 3; i < data.length; i += channels) {
    if (data[i] > maxAlpha) maxAlpha = data[i];
  }
  const targetMax = Math.max(0, Math.min(255, Math.round(255 * opacity)));
  if (maxAlpha > 0) {
    for (let i = 3; i < data.length; i += channels) {
      data[i] = Math.min(255, Math.round((data[i] / maxAlpha) * targetMax));
    }
  }
  return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
}

export async function watermarkBuffer(
  input: Buffer,
  options: { scale?: number; opacity?: number; logo?: "product" | "client" } = {}
) {
  const scale = options.scale ?? 0.72;
  const opacity = options.opacity ?? 0.5;
  const format = (await sharp(input, { failOn: "none" }).metadata()).format;
  // Se orienta y se limita a 2400 px (lo máximo que muestra la web) antes de la
  // marca: procesar fotos de 12 MP a tamaño completo hacía lenta cada subida.
  const { data: pixels, info } = await sharp(input, { failOn: "none" })
    .rotate()
    .resize({ width: MAX_WATERMARK_SIDE, height: MAX_WATERMARK_SIDE, fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const source = sharp(pixels, { raw: { width: info.width, height: info.height, channels: info.channels } });
  const width = info.width || 1;
  const height = info.height || 1;
  const watermarkWidth = Math.max(1, Math.round(width * scale));
  const watermarkHeight = Math.max(1, Math.round(height * scale));
  const logoPath = await resolveWatermarkLogo(options.logo);
  const logoBase = await sharp(logoPath)
    .resize({ width: watermarkWidth, height: watermarkHeight, fit: "inside", kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .png()
    .toBuffer();
  const logo = await withOpacity(logoBase, opacity);

  const output = source.composite([{ input: logo, gravity: "center", blend: "over" }]);
  return (format && format in sharp.format ? output.toFormat(format as keyof sharp.FormatEnum) : output.jpeg()).toBuffer();
}

export async function applyWatermark(
  input: Buffer,
  outputPath: string,
  options: { scale?: number; opacity?: number; logo?: "product" | "client" } = {}
) {
  const out = await watermarkBuffer(input, options);
  await fs.writeFile(outputPath, out);
}
