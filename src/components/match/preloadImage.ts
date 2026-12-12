/**
 * @fileoverview Image preloading with a per-URL promise cache so photos paint without a flash.
 */

const imageCache = new Map<string, Promise<boolean>>();

/**
 * Preloads an image URL and caches the result.
 * @param src - Image URL.
 * @returns True once decoded and ready to paint, false on error or a missing URL.
 */
export function preloadImage(src?: string | null): Promise<boolean> {
  if (!src) return Promise.resolve(false);

  const cached = imageCache.get(src);
  if (cached) return cached;

  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

/**
 * Preloads several image URLs, skipping empty ones.
 * @param urls - Image URLs.
 * @returns Each URL's load result.
 */
export function preloadImages(urls: Array<string | null | undefined>): Promise<boolean[]> {
  return Promise.all(urls.filter(Boolean).map((url) => preloadImage(url)));
}