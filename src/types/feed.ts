/**
 * @fileoverview Feed candidate, image and social-connection shapes returned by the feed API.
 */

export type FeedPrompt = {
  id?: string;
  prompt: string;
  answer: string;
  emoji?: string;
};

export type SocialFeedSnapshotItem = {
  id?: string;
  permalink: string;
  thumbnailUrl?: string;
};

export type PinterestPin = {
  id?: string;
  imageUrl: string;
  link: string;
  description?: string;
};

export type PinterestBoard = {
  url: string;
  name?: string;
  owner?: string;
  pins?: PinterestPin[];
  fetchedAt?: string | null;
};

export type IntegrationProvider =
  | 'steam'
  | 'pinterest'
  | 'spotify'
  | 'appleMusic'
  | 'letterboxd'
  | 'goodreads'
  | 'youtube'
  | 'strava';

/** One clickable tile inside a card integration (a game, film, book, track or video). */
export type IntegrationItem = {
  id?: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  link?: string;
};

/** A connected hub app as saved by the API. Pinterest lives in `pinterestBoard`. */
export type ProfileIntegration = {
  provider: Exclude<IntegrationProvider, 'pinterest'>;
  url: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  items?: IntegrationItem[];
  fetchedAt?: string | null;
};

export type SocialConnectionPublic = {
  handle: string;
  profileUrl: string;
  verifiedAt?: string | null;
  method?: string | null;
  feedSnapshot?: SocialFeedSnapshotItem[];
  snapshotAt?: string | null;
};

export type FeedUser = {
  email: string;
  _id?: string;
  name?: string;
  age?: string;
  gender?: string;
  pfp?: string;
  bio?: string;
  bioGenerated?: boolean;
  budget?: Array<{ max: number; min?: number }>;
  city?: string[] | string;
  neighborhood?: string;
  expectedMoveOut?: string;
  moveInFlexibilityMonths?: number;
  cleanlinessPreferences?: string;
  smokerPreferences?: string;
  petPreferences?: string;
  guestPreferences?: string;
  hobbies?: string[];
  createdAt?: string | Date;
  instagram?: string;
  twitter?: string;
  tiktok?: string;
  socialConnections?: {
    instagram?: SocialConnectionPublic | null;
    twitter?: SocialConnectionPublic | null;
    tiktok?: SocialConnectionPublic | null;
  };
  pinterestBoard?: PinterestBoard | null;
  integrations?: ProfileIntegration[];
  prompts?: FeedPrompt[];
  isVerified?: boolean;
  [key: string]: unknown;
};

export type FeedImageEntry = {
  image?: string;
  [key: string]: unknown;
};

export type FeedUsersMap = Record<string, FeedUser>;

export type FeedImagesMap = Record<string, FeedImageEntry[]>;

export type MatchPreview = {
  id: string;
  name: string;
  pfp: string;
};