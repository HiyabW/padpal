import type { SliderRangeAnswer } from '../../types/survey';

/** Labels submitted by the slim onboarding flow (KAN-11). */
export type OnboardingField =
  | 'age'
  | 'agePreferences'
  | 'city'
  | 'budget'
  | 'gender'
  | 'genderPreferences'
  | 'username'
  | 'phone'
  | 'phoneVerify';

export type OnboardingAnswers = {
  age: Date | null;
  agePreferences: SliderRangeAnswer;
  city: string[];
  budget: SliderRangeAnswer;
  gender: string;
  genderPreferences: string[];
  username: string;
  phone: string;
  phoneCode: string;
  phoneVerified: boolean;
};

export type OnboardingStepKind =
  | 'birthday'
  | 'agePreferences'
  | 'city'
  | 'budget'
  | 'gender'
  | 'genderPreferences'
  | 'username'
  | 'phone'
  | 'phoneVerify';

export type OnboardingStep = {
  id: OnboardingField;
  kind: OnboardingStepKind;
  title: string;
  subtitle: string;
};

/** Payload shape for POST /auth/survey from slim onboarding. */
export type SlimSurveyPayload = {
  age: string;
  agePreferences: number[];
  city: string[];
  budget: SliderRangeAnswer;
  gender: string;
  genderPreferences: string[];
  username: string;
  phone: string;
};
