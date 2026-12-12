/**
 * @fileoverview Fills empty onboarding answers with the API's suggestions (KAN-193).
 */

import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { apiFetch } from '../../api/client';
import type { OnboardingAnswers } from './types';

export type SignupPrefill = {
  username: string | null;
  photoUrl: string | null;
};

/**
 * Loads prefill suggestions for the signed-in user.
 * @returns Suggested username and photo, each null when there is none.
 */
export async function fetchSignupPrefill(): Promise<SignupPrefill> {
  const response = await apiFetch('/auth/prefill', { method: 'POST' });
  const data = (await response.json()) as Partial<SignupPrefill>;
  return { username: data.username ?? null, photoUrl: data.photoUrl ?? null };
}

/**
 * Applies suggestions to answers the person hasn't filled yet.
 * @param answers - Current onboarding answers.
 * @param prefill - Suggestions from the API.
 * @returns Answers with empty username and photos filled in.
 */
export function applySignupPrefill(
  answers: OnboardingAnswers,
  prefill: SignupPrefill
): OnboardingAnswers {
  return {
    ...answers,
    username: answers.username || prefill.username || '',
    photoUrls:
      answers.photoUrls.length === 0 && prefill.photoUrl ? [prefill.photoUrl] : answers.photoUrls,
  };
}

/**
 * Fetches prefill once when enabled and merges it into empty answers. Failures are ignored.
 * @param enabled - True once a signed-in user is on onboarding.
 * @param setAnswers - Onboarding answers setter.
 */
export function useSignupPrefill(
  enabled: boolean,
  setAnswers: Dispatch<SetStateAction<OnboardingAnswers>>
): void {
  const requested = useRef(false);

  useEffect(() => {
    if (!enabled || requested.current) return;
    requested.current = true;
    fetchSignupPrefill()
      .then((prefill) => setAnswers((prev) => applySignupPrefill(prev, prefill)))
      .catch((error: unknown) => {
        console.warn('Onboarding prefill unavailable', error);
      });
  }, [enabled, setAnswers]);
}
