/**
 * @fileoverview React Query fetchers for the feed and profiles.
 */

import { apiFetch } from './client';
import { normalizeFeedImages } from '../utils/feedImages';
import type {
  FeedImageEntry,
  FeedImagesMap,
  FeedUser,
  FeedUsersMap,
} from '../types/feed';

export type FeedData = {
  users: FeedUsersMap;
  images: FeedImagesMap;
  /** True when the API has another page after this one (KAN-191). */
  hasMore: boolean;
};

export type ProfileData = {
  user: FeedUser;
  images: FeedImageEntry[];
};

/**
 * How long feed data stays fresh before React Query refetches it in the background. Kept short
 * so a reopened app or a returning tab picks up new candidates (KAN-195).
 */
export const FEED_STALE_MS = 2 * 60 * 1000;

/**
 * Loads the first page of the ranked feed.
 * @returns Feed users and their images, keyed by email, and whether more pages exist.
 */
export function fetchFeed(): Promise<FeedData> {
  return fetchFeedPage([]);
}

/**
 * Loads the first feed page, skipping the API's Redis copy (pull to refresh).
 * @returns Freshly ranked feed users and their images, and whether more pages exist.
 */
export function fetchFreshFeed(): Promise<FeedData> {
  return fetchFeedPage([], { refresh: true });
}

/**
 * Loads one page of the ranked feed, skipping candidates already in the stack, and normalizes
 * each candidate's images.
 * @param exclude - Ids of candidates already in the stack.
 * @param options - Request options.
 * @param options.refresh - Ask the API to skip its cached first page.
 * @returns Feed users and their images, keyed by email, and whether more pages exist.
 */
export async function fetchFeedPage(
  exclude: string[],
  { refresh = false }: { refresh?: boolean } = {}
): Promise<FeedData> {
  const body: { exclude?: string[]; refresh?: boolean } = {};
  if (exclude.length > 0) body.exclude = exclude;
  if (refresh) body.refresh = true;
  const response = await apiFetch('/feed/', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  const data = await response.json();
  const rawImages = data?.images as FeedImagesMap | FeedImageEntry[] | undefined;
  const images: FeedImagesMap =
    rawImages && !Array.isArray(rawImages)
      ? Object.fromEntries(
          Object.entries(rawImages).map(([email, entries]) => [
            email,
            normalizeFeedImages(entries, email),
          ])
        )
      : {};
  return {
    users: (data?.compatibleUsers as FeedUsersMap) ?? {},
    images,
    hasMore: data?.hasMore === true,
  };
}

export type OwnProfileData = {
  user: FeedUser | null;
  images: FeedImageEntry[];
  hobbies?: unknown;
};

/**
 * Loads the signed-in user's profile.
 * @returns The user (or null), their images and hobbies.
 */
export async function fetchOwnProfile(): Promise<OwnProfileData> {
  const response = await apiFetch('/feed/getUser', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  const data = await response.json();
  const user = (data?.user as FeedUser | undefined) ?? null;
  return {
    user,
    images: normalizeFeedImages(data?.images, user?.email),
    hobbies: user?.hobbies ?? data?.hobbies,
  };
}

/**
 * Loads another user's profile.
 * @param id - The user's id.
 * @returns The user and their images.
 * @throws Error when the profile does not exist.
 */
export async function fetchProfile(id: string): Promise<ProfileData> {
  const response = await apiFetch('/feed/getUser', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
  const data = await response.json();
  const user = data?.user as FeedUser | undefined;
  if (!user?.email) throw new Error('Profile not found');
  return { user, images: normalizeFeedImages(data?.images, user.email) };
}
