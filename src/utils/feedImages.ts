import { baseURL } from '../api/client';
import type { FeedImageEntry } from '../types/feed';

/** Resolve API-relative image paths to an absolute URL the <img> can load. */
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
 * Normalize `/feed/getUser` and `/feed/` image payloads into a flat entry list.
 * Accepts an array, a per-email map, or nested `{ images: [...] }`.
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
