import type { OnboardingStep } from './types';

/**
 * Slim onboarding order (KAN-11, reorder KAN-58).
 * Identity first (username, phone), then preference steps.
 * Birthday / gender / city have mockups; remaining steps share the same chrome.
 */
export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'username',
    kind: 'username',
    title: 'Pick a username',
    subtitle: 'This is how other PadPals will find you.',
  },
  {
    id: 'phone',
    kind: 'phone',
    title: "What's your phone number?",
    subtitle: 'Used later for SMS invites — never shown publicly.',
  },
  {
    id: 'phoneVerify',
    kind: 'phoneVerify',
    title: 'Enter the code we texted you',
    subtitle: 'Check your SMS for a 6-digit verification code.',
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

export function ageFromBirthday(date: Date): number {
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const monthDiff = now.getMonth() - date.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < date.getDate())) {
    age -= 1;
  }
  return age;
}

export function formatBirthdayDisplay(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${mm} / ${dd} / ${yyyy}`;
}

/** Username: 3–20 chars, lowercase letters, numbers, underscore. */
export function isValidUsername(value: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(value);
}

export function isValidPhone(value: string): boolean {
  return /^\d{10}$/.test(value) && value[0] !== '0';
}

/** SMS OTP: 4–10 digits (Twilio Verify default is 6). */
export function isValidPhoneCode(value: string): boolean {
  return /^\d{4,10}$/.test(value);
}
