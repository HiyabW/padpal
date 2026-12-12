/**
 * @fileoverview Slim onboarding step list, defaults, photo limits and field validators.
 */

import type { OnboardingStep } from './types';

/**
 * Slim onboarding order (KAN-11, KAN-58, KAN-150).
 * Phone OTP first (number collected at signup), then username, then prefs.
 */
export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'phoneVerify',
    kind: 'phoneVerify',
    title: 'Verify your phone',
    subtitle: 'We texted a 6-digit code to the number from signup.',
  },
  {
    id: 'username',
    kind: 'username',
    title: 'Pick a username',
    subtitle: 'This is how other PadPals will find you.',
  },
  {
    id: 'age',
    kind: 'birthday',
    title: "When's your birthday?",
    subtitle: "You won't be able to change this.",
  },
  {
    id: 'moveIn',
    kind: 'moveIn',
    title: 'When do you want to move in?',
    subtitle: 'Pick a preferred date and how flexible you can be.',
  },
  {
    id: 'agePreferences',
    kind: 'agePreferences',
    title: 'What age should your roommate be?',
    subtitle: 'Set a range that feels right for you.',
  },
  {
    id: 'gender',
    kind: 'gender',
    title: 'What is your gender?',
    subtitle: 'This helps us show better roommate matches.',
  },
  {
    id: 'genderPreferences',
    kind: 'genderPreferences',
    title: 'Who would you like to be matched with?',
    subtitle: 'Select all that apply.',
  },
  {
    id: 'city',
    kind: 'city',
    title: 'Where do you want to move to?',
    subtitle: 'Search or move the map.',
  },
  {
    id: 'budget',
    kind: 'budget',
    title: "What's your monthly budget?",
    subtitle: 'Set a rent range in USD.',
  },
  {
    id: 'photos',
    kind: 'photos',
    title: 'Add a few photos',
    subtitle:
      'At least one photo — select up to three at once. These show on your feed card.',
  },
  {
    id: 'funPrompt',
    kind: 'funPrompt',
    title: 'Fun questions',
    subtitle:
      'Answer at least one — up to three. They show on your feed card between photos.',
  },
];

export const MIN_ONBOARDING_PHOTOS = 1;
export const MAX_ONBOARDING_PHOTOS = 3;

export const GENDER_OPTIONS = ['Man', 'Nonbinary', 'Woman'] as const;

export const GENDER_PREF_OPTIONS = ['Men', 'Women', 'Non binary'] as const;

export const DEFAULT_AGE_PREFS = { min: 18, max: 35 };
export const DEFAULT_BUDGET = { min: 800, max: 2500 };

/**
 * Age in whole years today.
 * @param date - Birthday.
 * @returns The age.
 */
export function ageFromBirthday(date: Date): number {
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const monthDiff = now.getMonth() - date.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < date.getDate())) {
    age -= 1;
  }
  return age;
}

/**
 * Formats a birthday as "MM / DD / YYYY".
 * @param date - Birthday.
 * @returns The display string.
 */
export function formatBirthdayDisplay(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${mm} / ${dd} / ${yyyy}`;
}

/**
 * Username: 3–20 chars, lowercase letters, numbers, underscore.
 * @param value - Username without the @.
 * @returns True when valid.
 */
export function isValidUsername(value: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(value);
}

/**
 * US phone: 10 digits, not starting with 0.
 * @param value - Digits only.
 * @returns True when valid.
 */
export function isValidPhone(value: string): boolean {
  return /^\d{10}$/.test(value) && value[0] !== '0';
}

/**
 * SMS OTP: 4–10 digits (Twilio Verify default is 6).
 * @param value - Code as typed.
 * @returns True when valid.
 */
export function isValidPhoneCode(value: string): boolean {
  return /^\d{4,10}$/.test(value);
}
