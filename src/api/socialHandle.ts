import { apiFetch } from './client';
import type { HandleAvailabilityResult } from '../pages/onboarding/steps/usernameAvailability';

export type SocialHandleProvider = 'instagram' | 'twitter' | 'tiktok';

/**
 * KAN-144: GET /auth/social/:provider/handle/available?handle=
 * Confirms format, PadPal uniqueness, and that the remote profile exists.
 */
export async function checkSocialHandleAvailable(
  provider: SocialHandleProvider,
  handle: string
): Promise<HandleAvailabilityResult> {
  const normalized = handle.replace(/^@/, '').toLowerCase().trim();
  const response = await apiFetch(
    `/auth/social/${provider}/handle/available?handle=${encodeURIComponent(normalized)}`
  );

  const data = (await response.json().catch(() => ({}))) as {
    available?: boolean;
    reason?: 'taken' | 'not_found';
    error?: { message?: string; status?: number };
  };

  if (response.status === 404) {
    throw new Error(data.error?.message || 'Could not find that account');
  }

  if (!response.ok) {
    throw new Error(data.error?.message || 'Could not verify handle');
  }

  return {
    available: Boolean(data.available),
    reason: data.reason,
  };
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
