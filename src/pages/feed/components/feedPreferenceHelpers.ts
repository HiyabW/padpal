/**
 * @fileoverview Reads and summarises the feed filter preferences stored on the user profile.
 */

import { DEFAULT_AGE_PREFS } from '../../onboarding/steps';
import type { SliderRangeAnswer } from '../../../types/survey';

export type FeedPreferenceId = 'gender' | 'city' | 'move' | 'age';

/**
 * Reads a string or string list from a profile field.
 * @param value - Stored value.
 * @returns Trimmed, non-empty strings.
 */
export function readStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry ?? '').trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }
  return [];
}

/**
 * Reads age preferences stored as `[{ min, max }]` or `[min, max]`.
 * @param value - Stored agePreferences.
 * @returns The range, or DEFAULT_AGE_PREFS when unset or invalid.
 */
export function readAgePreferences(value: unknown): SliderRangeAnswer {
  if (!Array.isArray(value) || value.length === 0) {
    return { ...DEFAULT_AGE_PREFS };
  }

  const first = value[0];
  if (typeof first === 'number') {
    const second = typeof value[1] === 'number' ? value[1] : first;
    return { min: first, max: second };
  }

  if (first && typeof first === 'object') {
    const record = first as { min?: unknown; max?: unknown };
    const min = Number(record.min);
    const max = Number(record.max);
    if (Number.isFinite(min) && Number.isFinite(max)) {
      return { min, max };
    }
  }

  return { ...DEFAULT_AGE_PREFS };
}

/**
 * Normalizes a stored move date into an `<input type="date">` value.
 * @param value - Stored date.
 * @returns YYYY-MM-DD (UTC day), or an empty string.
 */
export function readMoveDateInput(value: unknown): string {
  if (!value) return '';
  const date = new Date(String(value));
  if (!Number.isFinite(date.getTime())) {
    const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
    return match?.[1] ?? '';
  }
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Abbreviated card label, e.g. "Jan 12" (UTC calendar day).
 * @param value - Stored move date.
 * @returns The label, or null when unset.
 */
export function formatMoveInCardLabel(value: unknown): string | null {
  const input = readMoveDateInput(value);
  if (!input) return null;
  const date = new Date(`${input}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Keeps only verified candidates when the filter is on.
 * @param users - Feed candidates keyed by email.
 * @param verifiedOnly - Whether the verified filter is on.
 * @returns The same map when off; otherwise only users with `isVerified === true`.
 */
export function filterVerifiedUsers<T extends { isVerified?: boolean }>(
  users: Record<string, T>,
  verifiedOnly: boolean
): Record<string, T> {
  if (!verifiedOnly) return users;
  return Object.fromEntries(
    Object.entries(users).filter(([, user]) => user?.isVerified === true)
  );
}

/**
 * One-line summary of a filter for the settings menu.
 * @param id - Which preference.
 * @param user - Signed-in user's profile.
 * @returns The summary, or "Not set".
 */
export function summarizePreference(
  id: FeedPreferenceId,
  user: Record<string, unknown> | null | undefined
): string {
  if (!user) return 'Not set';

  if (id === 'gender') {
    const list = readStringList(user.genderPreferences);
    return list.length ? list.join(', ') : 'Not set';
  }

  if (id === 'city') {
    if (typeof user.neighborhood === 'string' && user.neighborhood.trim()) {
      return user.neighborhood.trim();
    }
    const list = readStringList(user.city);
    return list[0] || 'Not set';
  }

  if (id === 'move') {
    const input = readMoveDateInput(user.expectedMoveOut);
    if (!input) return 'Not set';
    const date = new Date(`${input}T00:00:00.000Z`);
    const dateLabel = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
    const flexRaw = Number(user.moveInFlexibilityMonths);
    const flex = Number.isFinite(flexRaw)
      ? Math.min(12, Math.max(0, Math.round(flexRaw)))
      : 0;
    if (flex <= 0) return dateLabel;
    return `${dateLabel} (±${flex} mo)`;
  }

  const range = readAgePreferences(user.agePreferences);
  return `${range.min}–${range.max}`;
}
