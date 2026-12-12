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

export const FEED_STALE_MS = 10 * 60 * 1000;

export async function fetchFeed(): Promise<FeedData> {
  const response = await apiFetch('/feed/', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  const data = await response.json();
  const rawImages = data?.images as FeedImagesMap | FeedImageEntry[] | undefined;
  const images: FeedImagesMap = {};
  if (rawImages && !Array.isArray(rawImages)) {
    Object.entries(rawImages).forEach(([email, entries]) => {
      images[email] = normalizeFeedImages(entries, email);
    });
  }
  return { users: (data?.compatibleUsers as FeedUsersMap) ?? {}, images };
}

export type OwnProfileData = {
  user: FeedUser | null;
  images: FeedImageEntry[];
  hobbies?: unknown;
};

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
