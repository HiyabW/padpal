import { apiFetch } from '../../api/client';
import { ageFromBirthday } from './steps';
import type { OnboardingAnswers, SlimSurveyPayload } from './types';

export function buildSlimSurveyPayload(answers: OnboardingAnswers): SlimSurveyPayload {
  if (!answers.age) {
    throw new Error('Birthday is required');
  }

  return {
    age: String(ageFromBirthday(answers.age)),
    agePreferences: [answers.agePreferences.min, answers.agePreferences.max],
    city: answers.city,
    budget: answers.budget,
    gender: answers.gender,
    genderPreferences: answers.genderPreferences,
    username: answers.username.replace(/^@/, '').toLowerCase(),
    phone: answers.phone,
  };
}

/**
 * Checks username availability.
 * Backend contract (SCRUM-80 / KAN-11): GET /auth/username/available?username=
 * Returns true when available; false when taken. Throws on transport errors.
 */
export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const normalized = username.replace(/^@/, '').toLowerCase();
  const response = await apiFetch(
    `/auth/username/available?username=${encodeURIComponent(normalized)}`
  );

  if (response.status === 404) {
    // Endpoint not deployed yet — allow continue; submit will enforce.
    return true;
  }

  if (!response.ok) {
    throw new Error('Could not verify username');
  }

  const data = (await response.json()) as { available?: boolean };
  return Boolean(data.available);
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
