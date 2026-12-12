/**
 * @fileoverview Username and handle availability states and input normalisation.
 */

export type UsernameAvailabilityStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'taken'
  | 'missing'
  | 'invalid'
  | 'error';

export const USERNAME_AVAILABILITY_DEBOUNCE_MS = 1000;

export type HandleAvailabilityResult =
  | boolean
  | {
      available: boolean;
      reason?: 'taken' | 'not_found';
    };

/**
 * Strips a leading @, lower-cases, and drops characters usernames can't have.
 * @param raw - Input as typed.
 * @returns The normalised username.
 */
export function normalizeUsernameInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

/**
 * Maps an availability check result to a field status.
 * @param result - Boolean or `{ available, reason }` from the API.
 * @returns 'available', 'taken' or 'missing'.
 */
export function availabilityFromCheck(
  result: HandleAvailabilityResult
): 'available' | 'taken' | 'missing' {
  if (typeof result === 'boolean') {
    return result ? 'available' : 'taken';
  }
  if (result.available) return 'available';
  if (result.reason === 'not_found') return 'missing';
  return 'taken';
}

/**
 * Formats a username for display with one leading @.
 * @param raw - Username.
 * @returns "@name", or an empty string.
 */
export function formatUsernameHandle(raw: string): string {
  const handle = String(raw || '')
    .trim()
    .replace(/^@+/, '');
  if (!handle) return '';
  return `@${handle}`;
}
