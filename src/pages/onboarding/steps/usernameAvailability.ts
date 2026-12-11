export type UsernameAvailabilityStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'taken'
  | 'invalid'
  | 'error';

export const USERNAME_AVAILABILITY_DEBOUNCE_MS = 1000;

export function normalizeUsernameInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

export function availabilityFromCheck(available: boolean): 'available' | 'taken' {
  return available ? 'available' : 'taken';
}

export function formatUsernameHandle(raw: string): string {
  const handle = String(raw || '')
    .trim()
    .replace(/^@+/, '');
  if (!handle) return '';
  return `@${handle}`;
}
