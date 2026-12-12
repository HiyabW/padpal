/**
 * @fileoverview Normalizes the API's varied image payload shapes into resolved image entries.
 */

import { baseURL } from '../api/client';
import type { FeedImageEntry } from '../types/feed';

/**
 * Resolves an API-relative image path to a URL an `<img>` can load.
 * Absolute, data, blob and root-relative URLs are returned unchanged.
 * @param url - Image URL or API-relative path.
 * @returns The loadable URL, or an empty string when there is none.
 */
export function resolveFeedImageUrl(url: string | undefined | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  const base = baseURL.replace(/\/$/, '');
  return `${base}/${trimmed.replace(/^\//, '')}`;
}

/**
 * Converts a string URL or an `{ image | url | src }` object into an entry with a resolved URL.
 * @param value - Raw image value.
 * @returns The entry, or null when it has no usable URL.
 */
function asEntry(value: unknown): FeedImageEntry | null {
  if (typeof value === 'string') {
    const image = resolveFeedImageUrl(value);
    return image ? { image } : null;
  }
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const raw =
    (typeof record.image === 'string' && record.image) ||
    (typeof record.url === 'string' && record.url) ||
    (typeof record.src === 'string' && record.src) ||
    '';
  const image = resolveFeedImageUrl(raw);
  return image ? { ...record, image } : null;
}

/**
 * Normalizes `/feed/getUser` and `/feed/` image payloads into a flat entry list.
 * Accepts an array, a per-email map, or nested `{ images: [...] }`; otherwise returns the
 * first non-empty array found among the object's values.
 * @param raw - Image payload in any of the supported shapes.
 * @param email - Owner's email, used to pick their entry from a per-email map.
 * @returns Image entries with resolved URLs.
 */
export function normalizeFeedImages(
  raw: unknown,
  email?: string | null
): FeedImageEntry[] {
  if (!raw) return [];

  if (Array.isArray(raw)) {
    return raw.map(asEntry).filter((entry): entry is FeedImageEntry => Boolean(entry));
  }

  if (typeof raw !== 'object') return [];

  const record = raw as Record<string, unknown>;

  if (email && Array.isArray(record[email])) {
    return normalizeFeedImages(record[email]);
  }

  if (Array.isArray(record.images)) {
    return normalizeFeedImages(record.images);
  }

  for (const value of Object.values(record)) {
    if (Array.isArray(value) && value.length > 0) {
      const normalized = normalizeFeedImages(value);
      if (normalized.length > 0) return normalized;
    }
  }

  return [];
}
