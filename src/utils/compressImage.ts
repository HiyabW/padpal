/**
 * @fileoverview Client-side resize and JPEG compression before profile photo upload (KAN-64, KAN-85).
 */

export type CompressImageOptions = {
  /** Longest edge in CSS pixels. */
  maxEdge?: number;
  /** JPEG quality 0–1. */
  quality?: number;
  /** Always re-encode to JPEG (required for HEIC and other non-uploadable types). */
  forceJpeg?: boolean;
};

const DEFAULT_MAX_EDGE = 1600;
const DEFAULT_QUALITY = 0.82;
/** JPEGs at or under this size and edge limit are uploaded untouched. */
const SMALL_JPEG_BYTES = 450_000;

/**
 * Frees a decoded bitmap's memory; HTML images need no cleanup.
 * @param source - Decoded image.
 */
function releaseSource(source: ImageBitmap | HTMLImageElement): void {
  releaseSource(source);
}

/**
 * Loads a URL into an `<img>` element.
 * @param url - Image URL.
 * @returns The loaded image.
 */
function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = url;
  });
}

/**
 * Decodes a file with `createImageBitmap`, falling back to an `<img>` element.
 * @param file - Image file.
 * @returns The decoded image.
 */
async function decodeToBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // iOS HEIC sometimes only decodes through an <img>.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    return await loadHtmlImage(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Encodes a canvas as a JPEG blob.
 * @param canvas - Source canvas.
 * @param quality - JPEG quality from 0 to 1.
 * @returns The JPEG blob.
 */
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
 * Downscales and re-encodes an image as JPEG so feed heroes stay light to decode.
 * Returns the original file when compression would not help or is unavailable,
 * unless `forceJpeg` is set (HEIC must never be returned unchanged).
 * @param file - Image to compress.
 * @param options - Size, quality and forced re-encode options.
 * @returns A JPEG file, or the original when it is already optimal or cannot be decoded.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  const maxEdge = options.maxEdge ?? DEFAULT_MAX_EDGE;
  const quality = options.quality ?? DEFAULT_QUALITY;
  const forceJpeg = Boolean(options.forceJpeg);

  if (typeof createImageBitmap !== 'function' && typeof Image === 'undefined') {
    return file;
  }

  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await decodeToBitmap(file);
  } catch {
    return file;
  }

  const width =
    'naturalWidth' in source ? source.naturalWidth || source.width : source.width;
  const height =
    'naturalHeight' in source
      ? source.naturalHeight || source.height
      : source.height;

  if (!width || !height) {
    releaseSource(source);
    return file;
  }

  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  if (
    !forceJpeg &&
    scale === 1 &&
    file.type === 'image/jpeg' &&
    file.size <= SMALL_JPEG_BYTES
  ) {
    releaseSource(source);
    return file;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    releaseSource(source);
    return file;
  }

  ctx.drawImage(source, 0, 0, targetW, targetH);
  releaseSource(source);

  let blob: Blob;
  try {
    blob = await canvasToJpegBlob(canvas, quality);
  } catch {
    return file;
  }

  if (
    !forceJpeg &&
    blob.size >= file.size &&
    file.type === 'image/jpeg' &&
    scale === 1
  ) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}
