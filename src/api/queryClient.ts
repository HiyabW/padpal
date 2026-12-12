/**
 * @fileoverview Shared React Query client, its localStorage persister, query keys, and the
 * cached last-signed-in user used for instant cold launches.
 */

import { QueryClient } from '@tanstack/react-query';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { removeOldestQuery } from '@tanstack/react-query-persist-client';

const CACHE_STORAGE_KEY = 'padpal.queryCache';
const LAST_USER_KEY = 'padpal.lastUser';
/**
 * How long cached queries survive in memory and on the device.
 */
export const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
// Bump when a cached response shape changes so old caches are dropped.
export const CACHE_BUSTER = 'v1';

/**
 * App-wide React Query client.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: CACHE_MAX_AGE_MS,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/**
 * Returns localStorage when it exists and is accessible.
 * @returns localStorage, or undefined during SSR or when storage is blocked.
 */
function storage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Persists the query cache to localStorage, evicting the oldest query when storage is full.
 */
export const queryPersister = createSyncStoragePersister({
  storage: storage(),
  key: CACHE_STORAGE_KEY,
  retry: removeOldestQuery,
});

/**
 * Query key factories, scoped by user id so accounts never share cache entries.
 */
export const queryKeys = {
  /**
   * Key for the viewer's ranked feed.
   * @param userId - Signed-in user id.
   * @returns The query key.
   */
  feed: (userId: string) => ['feed', userId] as const,
  /**
   * Key for the viewer's own profile.
   * @param userId - Signed-in user id.
   * @returns The query key.
   */
  ownProfile: (userId: string) => ['ownProfile', userId] as const,
  /**
   * Key for the viewer's chat list.
   * @param userId - Signed-in user id.
   * @returns The query key.
   */
  chats: (userId: string) => ['chats', userId] as const,
  /**
   * Key for another user's profile as seen by the viewer.
   * @param viewerId - Signed-in user id.
   * @param profileId - Profile owner's id.
   * @returns The query key.
   */
  profile: (viewerId: string, profileId: string) =>
    ['profile', viewerId, profileId] as const,
};

/**
 * Reads the last signed-in user saved by {@link writeLastUser}.
 * @returns The saved user, or null.
 */
export function readLastUser<T>(): T | null {
  try {
    const raw = storage()?.getItem(LAST_USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/**
 * Saves the signed-in user so the next cold launch can render before `/auth/me` returns.
 * @param user - User to save.
 */
export function writeLastUser(user: unknown): void {
  try {
    storage()?.setItem(LAST_USER_KEY, JSON.stringify(user));
  } catch {
    // Storage full or unavailable: cold launch just waits for /auth/me.
  }
}

/**
 * Drops every cached response, in memory and on the device, so nothing carries over between accounts.
 */
export function clearQueryCache(): void {
  queryClient.cancelQueries();
  queryClient.clear();
  try {
    storage()?.removeItem(CACHE_STORAGE_KEY);
    storage()?.removeItem(LAST_USER_KEY);
  } catch {
    // Nothing persisted.
  }
}
