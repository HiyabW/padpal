import { DEFAULT_AGE_PREFS } from '../../onboarding/steps';
import type { SliderRangeAnswer } from '../../../types/survey';

export type FeedPreferenceId = 'gender' | 'city' | 'move' | 'age';

export function readStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry ?? '').trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }
  return [];
}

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

/** Normalize stored move date into `<input type="date">` value. */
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

export function moveDateToPayload(dateInput: string): string {
  // Send midnight UTC so the feed's "future move-out" check is stable.
  return `${dateInput}T00:00:00.000Z`;
}

/** Abbreviated card label, e.g. "Jan 12" (UTC calendar day). */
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

/** Session-only feed cut. Off returns the same map; on keeps `isVerified === true`. */
export function filterVerifiedUsers<T extends { isVerified?: boolean }>(
  users: Record<string, T>,
  verifiedOnly: boolean
): Record<string, T> {
  if (!verifiedOnly) return users;
  return Object.fromEntries(
    Object.entries(users).filter(([, user]) => user?.isVerified === true)
  );
}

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
