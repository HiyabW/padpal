/**
 * @fileoverview Integration hub API: which apps the hub offers, and connecting or removing one.
 */

import apiFetch from './client';
import type { FeedUser, IntegrationProvider } from '../types/feed';

/** Apps every build offers; Apple Music is added only when the API turns its flag on. */
export const DEFAULT_HUB_PROVIDERS: IntegrationProvider[] = [
  'steam',
  'pinterest',
  'spotify',
  'letterboxd',
  'goodreads',
  'youtube',
  'strava',
];

type IntegrationUserResponse = { user?: FeedUser };

/**
 * Loads the apps the hub offers (`GET /auth/integrations/config`).
 * @returns Provider ids, or the default list when the API is unreachable.
 */
export async function fetchHubProviders(): Promise<IntegrationProvider[]> {
  try {
    const response = await apiFetch('/auth/integrations/config');
    const data = (await response.json()) as { providers?: unknown };
    const providers = Array.isArray(data.providers)
      ? data.providers.filter((id): id is IntegrationProvider => typeof id === 'string')
      : [];
    return providers.length ? providers : DEFAULT_HUB_PROVIDERS;
  } catch {
    return DEFAULT_HUB_PROVIDERS;
  }
}

/**
 * Connects an app from a pasted public link (`PUT /auth/integrations/:provider`).
 * @param provider - Hub app (not Pinterest, which saves through the profile).
 * @param url - Pasted link.
 * @returns The updated user.
 * @throws {import('./client').ApiError} When the link can't be read or the card is full.
 */
export async function connectIntegration(
  provider: Exclude<IntegrationProvider, 'pinterest'>,
  url: string
): Promise<FeedUser | undefined> {
  const response = await apiFetch(`/auth/integrations/${provider}`, {
    method: 'PUT',
    body: JSON.stringify({ url }),
  });
  const data = (await response.json()) as IntegrationUserResponse;
  return data.user;
}

/**
 * Removes an app from the card (`DELETE /auth/integrations/:provider`).
 * @param provider - Hub app.
 * @returns The updated user.
 * @throws {import('./client').ApiError} When removing fails.
 */
export async function removeIntegration(
  provider: Exclude<IntegrationProvider, 'pinterest'>
): Promise<FeedUser | undefined> {
  const response = await apiFetch(`/auth/integrations/${provider}`, { method: 'DELETE' });
  const data = (await response.json()) as IntegrationUserResponse;
  return data.user;
}
