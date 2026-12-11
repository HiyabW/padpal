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

export function normalizeUsernameInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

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

export function formatUsernameHandle(raw: string): string {
  const handle = String(raw || '')
    .trim()
    .replace(/^@+/, '');
  if (!handle) return '';
  return `@${handle}`;
}
