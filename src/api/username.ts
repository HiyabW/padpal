/**
 * @fileoverview Username availability lookup used by onboarding and profile settings.
 */

import { apiFetch } from './client';

/**
 * Checks whether a username is free (KAN-104), ignoring a leading `@` and case.
 * @param username - Username as typed by the user.
 * @returns True when available, false when taken.
 * @throws Error when the request fails.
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
