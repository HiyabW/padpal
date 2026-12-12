/**
 * @fileoverview Profile shapes used by the profile screens.
 */

import type { FeedImageEntry } from "./feed";

export type ProfileUser = {
  name?: string;
  age?: string;
  gender?: string;
  expectedMoveOut?: string;
  moveInFlexibilityMonths?: number;
  agePreferences?: Array<{ min: number; max: number }>;
  budget?: Array<{ min: number; max: number }>;
  genderPreferences?: string[];
  [key: string]: unknown;
};

export type ProfileImages = FeedImageEntry[];