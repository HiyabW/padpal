/** Client-side resize + JPEG compress before profile photo upload (KAN-64). */

export type CompressImageOptions = {
  /** Longest edge in CSS pixels. */
  maxEdge?: number;
  /** JPEG quality 0–1. */
  quality?: number;
};

const DEFAULT_MAX_EDGE = 1600;
const DEFAULT_QUALITY = 0.82;

function loadImageBitmap(file: File): Promise<ImageBitmap> {
  return createImageBitmap(file);
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Image compression failed'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Downscale and re-encode as JPEG so feed heroes stay light to decode.
 * Returns the original file when compression would not help or is unavailable.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  const maxEdge = options.maxEdge ?? DEFAULT_MAX_EDGE;
  const quality = options.quality ?? DEFAULT_QUALITY;

  if (typeof createImageBitmap !== 'function') {
    return file;
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await loadImageBitmap(file);
  } catch {
    return file;
  }

  const { width, height } = bitmap;
  if (!width || !height) {
    bitmap.close();
    return file;
  }

  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  // Skip work when already small JPEG and under the edge limit.
  if (
    scale === 1 &&
    file.type === 'image/jpeg' &&
    file.size <= 450_000
  ) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  let blob: Blob;
  try {
    blob = await canvasToJpegBlob(canvas, quality);
  } catch {
    return file;
  }

  if (blob.size >= file.size && file.type === 'image/jpeg' && scale === 1) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}
