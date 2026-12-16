"use client";

export type PreparedImage = {
  main: Blob;
  thumb: Blob;
  width: number;
  height: number;
  mime: string;
  ext: string;
};

const MAX_MAIN_EDGE = 1920;
const MAX_THUMB_EDGE = 640;

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not process this image."));
      },
      "image/jpeg",
      quality,
    );
  });
}

function drawScaled(
  bitmap: ImageBitmap,
  maxEdge: number,
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  return { canvas, width, height };
}

/**
 * Client-side image preparation: resizes the full-size photo and produces a
 * lightweight thumbnail so galleries and covers load quickly.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image could not be read. Try a JPEG, PNG or WebP file.");
  }
  try {
    const mainDraw = drawScaled(bitmap, MAX_MAIN_EDGE);
    const main = await canvasToBlob(mainDraw.canvas, 0.86);
    const thumbDraw = drawScaled(bitmap, MAX_THUMB_EDGE);
    const thumb = await canvasToBlob(thumbDraw.canvas, 0.78);
    return {
      main,
      thumb,
      width: mainDraw.width,
      height: mainDraw.height,
      mime: "image/jpeg",
      ext: "jpg",
    };
  } finally {
    bitmap.close();
  }
}
