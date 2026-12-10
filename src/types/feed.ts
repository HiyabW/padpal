export type FeedUser = {
  email: string;
  _id?: string;
  name?: string;
  age?: string;
  gender?: string;
  pfp?: string;
  bio?: string;
  budget?: Array<{ max: number; min?: number }>;
  expectedMoveOut?: string;
  cleanlinessPreferences?: string;
  smokerPreferences?: string;
  petPreferences?: string;
  guestPreferences?: string;
  hobbies?: string[];
  [key: string]: unknown;
};

export type FeedImageEntry = {
  image?: string;
  [key: string]: unknown;
};

export type FeedUsersMap = Record<string, FeedUser>;

export type FeedImagesMap = Record<string, FeedImageEntry[]>;

export type MatchPreview = {
  name: string;
  pfp: string;
};