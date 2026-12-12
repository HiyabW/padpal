/**
 * @fileoverview Onboarding API calls: build and submit the survey payload, save photos,
 * and send/verify the phone code.
 */

import { apiFetch } from '../../api/client';
import {
  FALLBACK_PROMPT_CATALOG,
  MAX_PROMPT_ANSWERS,
  MIN_PROMPT_ANSWERS,
  buildPromptAnswersPayload,
  countAnsweredPrompts,
} from '../../api/prompts';
import { checkUsernameAvailable } from '../../api/username';
import { ageFromBirthday, MAX_ONBOARDING_PHOTOS, MIN_ONBOARDING_PHOTOS } from './steps';
import {
  isFutureMoveInDate,
  localDateToUtcPayload,
  normalizeFlexibilityMonths,
} from './steps/datePillHelpers';
import type { OnboardingAnswers, SlimSurveyPayload } from './types';

export { checkUsernameAvailable };

/**
 * Validates onboarding answers and builds the /auth/survey payload.
 * @param answers - Collected answers.
 * @param catalog - Prompt catalog used to map answers to prompts.
 * @returns The payload.
 * @throws {Error} When the birthday, a future move-in date or a prompt answer is missing.
 */
export function buildSlimSurveyPayload(
  answers: OnboardingAnswers,
  catalog = FALLBACK_PROMPT_CATALOG
): SlimSurveyPayload {
  if (!answers.age) {
    throw new Error('Birthday is required');
  }
  if (!answers.expectedMoveOut || !isFutureMoveInDate(answers.expectedMoveOut)) {
    throw new Error('Move-in date is required');
  }

  const answered = countAnsweredPrompts(answers.funPromptAnswers);
  if (answered < MIN_PROMPT_ANSWERS) {
    throw new Error('Answer at least one fun question');
  }
  if (answered > MAX_PROMPT_ANSWERS) {
    throw new Error(`You can answer up to ${MAX_PROMPT_ANSWERS} fun questions`);
  }

  const prompts = buildPromptAnswersPayload(
    catalog,
    answers.funPromptAnswers,
    MAX_PROMPT_ANSWERS
  );
  if (prompts.length < MIN_PROMPT_ANSWERS) {
    throw new Error('Answer at least one fun question');
  }

  return {
    age: String(ageFromBirthday(answers.age)),
    agePreferences: [
      {
        min: answers.agePreferences.min,
        max: answers.agePreferences.max,
      },
    ],
    city: answers.city,
    ...(answers.neighborhoodId ? { neighborhoodId: answers.neighborhoodId } : {}),
    budget: [{ min: answers.budget.min, max: answers.budget.max }],
    expectedMoveOut: localDateToUtcPayload(answers.expectedMoveOut),
    moveInFlexibilityMonths: normalizeFlexibilityMonths(
      answers.moveInFlexibilityMonths
    ),
    gender: answers.gender,
    genderPreferences: answers.genderPreferences,
    username: answers.username.replace(/^@/, '').toLowerCase(),
    ...(answers.phone ? { phone: answers.phone } : {}),
    prompts,
  };
}

/**
 * Saves the uploaded photo URLs to the profile.
 * @param photoUrls - Uploaded photo URLs.
 * @returns Resolves once saved.
 * @throws {Error} When the count is out of range or saving fails.
 */
export async function saveOnboardingPhotos(photoUrls: string[]): Promise<void> {
  const urls = photoUrls.filter(Boolean);
  if (urls.length < MIN_ONBOARDING_PHOTOS) {
    throw new Error(`Add at least ${MIN_ONBOARDING_PHOTOS} photo`);
  }
  if (urls.length > MAX_ONBOARDING_PHOTOS) {
    throw new Error(`You can upload up to ${MAX_ONBOARDING_PHOTOS} photos`);
  }

  const response = await apiFetch('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify({ images: urls }),
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Could not save photos'));
  }
}

/**
 * Error message from an API error body.
 * @param response - Failed response.
 * @param fallback - Message to use when the body has none.
 * @returns The message.
 */
async function readApiError(
  response: Response,
  fallback: string
): Promise<string> {
  const data = (await response.json().catch(() => ({}))) as {
    error?: { message?: string };
    message?: string;
  };
  return data?.error?.message || data?.message || fallback;
}

/**
 * KAN-59: starts Twilio Verify SMS for the given phone.
 * @param phone - 10-digit phone.
 * @returns `{ mock: true }` when the API is in mock mode.
 * @throws {Error} When sending fails.
 */
export async function sendPhoneCode(phone: string): Promise<{ mock?: boolean }> {
  const response = await apiFetch('/auth/phone/send-code', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Could not send verification code'));
  }

  return (await response.json().catch(() => ({}))) as { mock?: boolean };
}

/**
 * KAN-59: confirms the SMS code and marks the phone verified on the user.
 * @param phone - 10-digit phone.
 * @param code - Code from the SMS.
 * @returns Resolves once verified.
 * @throws {Error} When the code is rejected.
 */
export async function verifyPhoneCode(phone: string, code: string): Promise<void> {
  const response = await apiFetch('/auth/phone/verify-code', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Could not verify code'));
  }
}

/**
 * Submits onboarding answers to /auth/survey.
 * @param answers - Collected answers.
 * @param catalog - Prompt catalog used to map answers to prompts.
 * @returns Resolves once saved.
 * @throws {Error} When validation or saving fails.
 */
export async function submitSlimSurvey(
  answers: OnboardingAnswers,
  catalog = FALLBACK_PROMPT_CATALOG
): Promise<void> {
  const payload = buildSlimSurveyPayload(answers, catalog);
  const response = await apiFetch('/auth/survey', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await readApiError(response, 'Could not save onboarding answers')
    );
  }

  await saveOnboardingPhotos(answers.photoUrls);
}
