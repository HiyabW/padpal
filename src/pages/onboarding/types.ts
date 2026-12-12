/**
 * @fileoverview Types for slim onboarding answers, steps and the survey payload.
 */

import type { SliderRangeAnswer } from '../../types/survey';
import type { PromptAnswer } from '../../api/prompts';

/** Labels submitted by the slim onboarding flow (KAN-11). */
export type OnboardingField =
  | 'age'
  | 'agePreferences'
  | 'city'
  | 'budget'
  | 'moveIn'
  | 'photos'
  | 'gender'
  | 'genderPreferences'
  | 'username'
  | 'phoneVerify'
  | 'funPrompt';

export type OnboardingAnswers = {
  age: Date | null;
  agePreferences: SliderRangeAnswer;
  city: string[];
  neighborhoodId: string;
  budget: SliderRangeAnswer;
  /** Preferred move-in date (KAN-125). */
  expectedMoveOut: Date | null;
  /** ± months around preferred move-in (0–12). */
  moveInFlexibilityMonths: number;
  gender: string;
  genderPreferences: string[];
  username: string;
  phone: string;
  phoneCode: string;
  phoneVerified: boolean;
  /** Digits of the phone that completed OTP (KAN-104). */
  verifiedPhone: string;
  /** Uploaded profile image URLs (1–3) for finish PATCH (KAN-123). */
  photoUrls: string[];
  /**
   * Fun prompt answers keyed by catalog id.
   * At least one required; at most three (shared with profile settings).
   */
  funPromptAnswers: Record<string, string>;
};

export type OnboardingStepKind =
  | 'birthday'
  | 'agePreferences'
  | 'city'
  | 'budget'
  | 'moveIn'
  | 'photos'
  | 'gender'
  | 'genderPreferences'
  | 'username'
  | 'phoneVerify'
  | 'funPrompt';

export type OnboardingStep = {
  id: OnboardingField;
  kind: OnboardingStepKind;
  title: string;
  subtitle: string;
};

/** Payload shape for POST /auth/survey from slim onboarding. */
export type SlimSurveyPayload = {
  age: string;
  agePreferences: SliderRangeAnswer[];
  city: string[];
  neighborhoodId?: string;
  budget: SliderRangeAnswer[];
  expectedMoveOut: string;
  moveInFlexibilityMonths: number;
  gender: string;
  genderPreferences: string[];
  username: string;
  phone?: string;
  prompts: PromptAnswer[];
};
