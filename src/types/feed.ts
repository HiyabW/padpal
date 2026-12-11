export type FeedPrompt = {
  id?: string;
  prompt: string;
  answer: string;
  emoji?: string;
};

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