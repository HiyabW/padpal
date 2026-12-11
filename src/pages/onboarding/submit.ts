import { apiFetch } from '../../api/client';
import { REQUIRED_SIGNUP_PROMPT_ID } from '../../api/prompts';
import { checkUsernameAvailable } from '../../api/username';
import { ageFromBirthday } from './steps';
import type { OnboardingAnswers, SlimSurveyPayload } from './types';

export { checkUsernameAvailable };

export function buildSlimSurveyPayload(answers: OnboardingAnswers): SlimSurveyPayload {
  if (!answers.age) {
    throw new Error('Birthday is required');
  }

  const promptId = answers.funPromptId || REQUIRED_SIGNUP_PROMPT_ID;
  const promptLabel = answers.funPromptLabel || 'My biggest hear me out...';
  const promptAnswer = answers.funPromptAnswer.trim();
  if (!promptAnswer) {
    throw new Error('Fun prompt answer is required');
  }

  return {
    age: String(ageFromBirthday(answers.age)),
    agePreferences: [answers.agePreferences.min, answers.agePreferences.max],
    city: answers.city,
    ...(answers.neighborhoodId ? { neighborhoodId: answers.neighborhoodId } : {}),
    budget: answers.budget,
    gender: answers.gender,
    genderPreferences: answers.genderPreferences,
    username: answers.username.replace(/^@/, '').toLowerCase(),
    phone: answers.phone,
    prompts: [
      {
        id: promptId,
        emoji: answers.funPromptEmoji || '🌶️',
        prompt: promptLabel,
        answer: promptAnswer,
      },
    ],
  };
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

export async function submitSlimSurvey(answers: OnboardingAnswers): Promise<void> {
  const payload = buildSlimSurveyPayload(answers);
  const response = await apiFetch('/auth/survey', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await readApiError(response, 'Could not save onboarding answers')
    );
  }
}
