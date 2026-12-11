import { apiFetch } from './client';

export type SocialHandleProvider = 'instagram' | 'twitter' | 'tiktok';

/**
 * KAN-144: GET /auth/social/:provider/handle/available?handle=
 * Returns true when available; false when taken. Throws on transport/API errors.
 */
export async function checkSocialHandleAvailable(
  provider: SocialHandleProvider,
  handle: string
): Promise<boolean> {
  const normalized = handle.replace(/^@/, '').toLowerCase().trim();
  const response = await apiFetch(
    `/auth/social/${provider}/handle/available?handle=${encodeURIComponent(normalized)}`
  );

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    throw new Error(data.error?.message || 'Could not verify handle');
  }

  const data = (await response.json()) as { available?: boolean };
  return Boolean(data.available);
}

export function normalizeInstagramHandleInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 30);
}

export function isValidInstagramHandle(value: string): boolean {
  return /^[a-z0-9._]{1,30}$/.test(value);
}

export function normalizeTwitterHandleInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 15);
}

export function isValidTwitterHandle(value: string): boolean {
  return /^[a-z0-9_]{1,15}$/.test(value);
}

export function normalizeTikTokHandleInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 24);
}

export function isValidTikTokHandle(value: string): boolean {
  return /^[a-z0-9._]{2,24}$/.test(value);
}
