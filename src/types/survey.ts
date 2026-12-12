/**
 * @fileoverview Survey question, answer and profile payload types.
 */

export type SurveyQuestionOption = {
  name: string;
};

export type SurveyQuestion = {
  id: number;
  text: string;
  subtext?: string;
  label: string;
  type: string;
  options?: SurveyQuestionOption[];
  min?: number;
  max?: number;
  placeholder?: string;
};

export type SliderRangeAnswer = {
  min: number;
  max: number;
};

/** Values stored per survey question label (onboarding + profile fields). */
export type SurveyAnswerValue =
  | string
  | string[]
  | number[]
  | SliderRangeAnswer[]
  | Array<string | null>
  | Date
  | null;

export type SurveyAnswers = Record<string, SurveyAnswerValue>;

/**
 * Extracts the string entries from a survey answer.
 * @param value - Stored answer.
 * @returns The string items, or an empty array for non-array answers.
 */
export function stringsFromAnswer(value: SurveyAnswerValue | undefined): string[] {
  if (!Array.isArray(value)) return [];
  // Array.isArray leaves a union of array types, whose filter overloads are not mutually callable.
  return (value as readonly unknown[]).filter(
    (item): item is string => typeof item === "string"
  );
}

export type ProfileFieldPayload = {
  age?: string;
  agePreferences?: number[];
  budget?: number[] | { min: number; max: number };
  city?: string[];
  cleanlinessPreferences?: string;
  gender?: string;
  genderPreferences?: string[];
  guestPreferences?: string;
  leaseType?: string[];
  petPreferences?: string;
  smokerPreferences?: string;
  bio?: string;
  expectedMoveOut?: string;
  moveInFlexibilityMonths?: number;
  hobbies?: string[];
  pictures?: Array<string | null>;
  email?: string;
  phone?: string;
  password?: string;
  name?: string;
  /** Public handle collected in slim onboarding (KAN-11). */
  username?: string;
};