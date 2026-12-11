import type { SliderRangeAnswer } from '../../types/survey';
import type { PromptAnswer } from '../../api/prompts';

/** Labels submitted by the slim onboarding flow (KAN-11). */
export type OnboardingField =
  | 'age'
  | 'agePreferences'
  | 'city'
  | 'budget'
  | 'photos'
  | 'gender'
  | 'genderPreferences'
  | 'username'
  | 'phone'
  | 'phoneVerify'
  | 'funPrompt';

export type OnboardingAnswers = {
  age: Date | null;
  agePreferences: SliderRangeAnswer;
  city: string[];
  neighborhoodId: string;
  budget: SliderRangeAnswer;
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
  /** Chosen catalog fun prompt answer (any catalog id is fine — KAN-123). */
  funPromptAnswer: string;
  funPromptId: string;
  funPromptEmoji: string;
  funPromptLabel: string;
};

export type OnboardingStepKind =
  | 'birthday'
  | 'agePreferences'
  | 'city'
  | 'budget'
  | 'photos'
  | 'gender'
  | 'genderPreferences'
  | 'username'
  | 'phone'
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
  gender: string;
  genderPreferences: string[];
  username: string;
  phone: string;
  prompts: PromptAnswer[];
};
