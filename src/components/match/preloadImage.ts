const imageCache = new Map<string, Promise<boolean>>();

/**
 * Preload an image URL and cache the result. Resolves true when decoded and ready to paint.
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

export function preloadImages(urls: Array<string | null | undefined>): Promise<boolean[]> {
  return Promise.all(urls.filter(Boolean).map((url) => preloadImage(url)));
}