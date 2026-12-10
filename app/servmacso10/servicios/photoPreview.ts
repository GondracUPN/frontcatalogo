"use client";

const PREVIEW_WIDTH = 800;
const CLOUDINARY_UPLOAD = "/image/upload/";

/** Versión ligera de una foto ya publicada, solo para mostrarla en el panel. */
export function savedPhotoPreview(url: string) {
  if (!url.startsWith("https://res.cloudinary.com/") || !url.includes(CLOUDINARY_UPLOAD)) return url;
  return url.replace(CLOUDINARY_UPLOAD, `${CLOUDINARY_UPLOAD}c_limit,w_${PREVIEW_WIDTH},f_auto,q_auto/`);
}

/** Miniatura de una foto local: mostrar el original 4K congela el panel al desplazarse y arrastrar. */
export async function createLocalPreview(file: File): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
    resizeWidth: PREVIEW_WIDTH,
    resizeQuality: "medium",
  });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.8));
  } finally {
    bitmap.close();
  }
}
