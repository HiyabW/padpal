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
};

export type ProfileData = {
  user: FeedUser;
  images: FeedImageEntry[];
};

/**
 * How long feed data stays fresh before React Query refetches it.
 */
export const FEED_STALE_MS = 10 * 60 * 1000;

/**
 * Loads the ranked feed and normalizes each candidate's images.
 * @returns Feed users and their images, keyed by email.
 */
export async function fetchFeed(): Promise<FeedData> {
  const response = await apiFetch('/feed/', {
    method: 'POST',
    body: JSON.stringify({}),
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
  return { users: (data?.compatibleUsers as FeedUsersMap) ?? {}, images };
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
