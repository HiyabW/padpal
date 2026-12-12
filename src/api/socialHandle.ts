/**
 * @fileoverview Social handle checks: availability lookups plus per-network input normalizers and validators.
 */

import { apiFetch } from './client';
import type { HandleAvailabilityResult } from '../pages/onboarding/steps/usernameAvailability';

export type SocialHandleProvider = 'instagram' | 'twitter' | 'tiktok';

/**
 * Checks a social handle (KAN-144): valid format, not used on PadPal, and the remote profile exists.
 * @param provider - Social network.
 * @param handle - Handle as typed, with or without `@`.
 * @returns Whether the handle is available and, if not, why.
 * @throws Error when the account does not exist or the check fails.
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

/**
 * Normalizes typed Instagram input: drops `@`, lowercases, strips invalid characters, caps at 30.
 * @param raw - Raw input.
 * @returns The normalized handle.
 */
export function normalizeInstagramHandleInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 30);
}

/**
 * Validates an Instagram handle (1-30 of a-z, 0-9, `.`, `_`).
 * @param value - Normalized handle.
 * @returns True when valid.
 */
export function isValidInstagramHandle(value: string): boolean {
  return /^[a-z0-9._]{1,30}$/.test(value);
}

/**
 * Normalizes typed X/Twitter input: drops `@`, lowercases, strips invalid characters, caps at 15.
 * @param raw - Raw input.
 * @returns The normalized handle.
 */
export function normalizeTwitterHandleInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 15);
}

/**
 * Validates an X/Twitter handle (1-15 of a-z, 0-9, `_`).
 * @param value - Normalized handle.
 * @returns True when valid.
 */
export function isValidTwitterHandle(value: string): boolean {
  return /^[a-z0-9_]{1,15}$/.test(value);
}

/**
 * Normalizes typed TikTok input: drops `@`, lowercases, strips invalid characters, caps at 24.
 * @param raw - Raw input.
 * @returns The normalized handle.
 */
export function normalizeTikTokHandleInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 24);
}

/**
 * Validates a TikTok handle (2-24 of a-z, 0-9, `.`, `_`).
 * @param value - Normalized handle.
 * @returns True when valid.
 */
export function isValidTikTokHandle(value: string): boolean {
  return /^[a-z0-9._]{2,24}$/.test(value);
}
