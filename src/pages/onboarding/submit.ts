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

/** KAN-59: start Twilio Verify SMS for the given phone. */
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

/** KAN-59: confirm SMS code and mark phone verified on the user. */
export async function verifyPhoneCode(phone: string, code: string): Promise<void> {
  const response = await apiFetch('/auth/phone/verify-code', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Could not verify code'));
  }
}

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
