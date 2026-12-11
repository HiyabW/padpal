import { apiFetch } from './client';

/**
 * KAN-104: GET /auth/username/available?username=
 * Returns true when available; false when taken. Throws on transport/API errors.
 */
export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const normalized = username.replace(/^@/, '').toLowerCase().trim();
  const response = await apiFetch(
    `/auth/username/available?username=${encodeURIComponent(normalized)}`
  );

  if (!response.ok) {
    throw new Error('Could not verify username');
  }

  const data = (await response.json()) as { available?: boolean };
  return Boolean(data.available);
}
