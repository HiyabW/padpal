import { QueryClient } from '@tanstack/react-query';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { removeOldestQuery } from '@tanstack/react-query-persist-client';

const CACHE_STORAGE_KEY = 'padpal.queryCache';
const LAST_USER_KEY = 'padpal.lastUser';
export const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
// Bump when a cached response shape changes so old caches are dropped.
export const CACHE_BUSTER = 'v1';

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

function storage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

export const queryPersister = createSyncStoragePersister({
  storage: storage(),
  key: CACHE_STORAGE_KEY,
  retry: removeOldestQuery,
});

export const queryKeys = {
  feed: (userId: string) => ['feed', userId] as const,
  ownProfile: (userId: string) => ['ownProfile', userId] as const,
  chats: (userId: string) => ['chats', userId] as const,
  profile: (viewerId: string, profileId: string) =>
    ['profile', viewerId, profileId] as const,
};

export function readLastUser<T>(): T | null {
  try {
    const raw = storage()?.getItem(LAST_USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeLastUser(user: unknown): void {
  try {
    storage()?.setItem(LAST_USER_KEY, JSON.stringify(user));
  } catch {
    // Storage full or unavailable: cold launch just waits for /auth/me.
  }
}

/** Drops every cached response, in memory and on the device, so nothing carries over between accounts. */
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
