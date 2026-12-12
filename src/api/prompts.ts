/**
 * @fileoverview Profile prompt catalog: fetching it, counting answers and building the survey payload.
 */

import { apiFetch } from './client';

export type PromptCatalogEntry = {
  id: string;
  emoji: string;
  prompt: string;
  required: boolean;
};

export type PromptAnswer = {
  id: string;
  emoji?: string;
  prompt: string;
  answer: string;
};

/** Minimum answered prompts needed to continue. */
export const MIN_PROMPT_ANSWERS = 1;
/** Maximum prompts a profile shows at once. */
export const MAX_PROMPT_ANSWERS = 3;

/**
 * Counts prompts with a non-blank answer.
 * @param answersById - Answers keyed by prompt id.
 * @returns Number of answered prompts.
 */
export function countAnsweredPrompts(
  answersById: Record<string, string>
): number {
  return Object.values(answersById).filter((value) =>
    Boolean(String(value || '').trim())
  ).length;
}

/** Copy of the palpal-api KAN-66 catalog so onboarding still works if the endpoint is down. */
export const FALLBACK_PROMPT_CATALOG: PromptCatalogEntry[] = [
  {
    id: 'hear-me-out',
    emoji: '🌶️',
    prompt: 'My biggest hear me out...',
    required: false,
  },
  {
    id: 'home-vibe',
    emoji: '🏠',
    prompt: 'The vibe I want at home is...',
    required: false,
  },
  {
    id: 'green-flag',
    emoji: '✨',
    prompt: 'A green flag in a roommate is...',
    required: false,
  },
  {
    id: 'always-share',
    emoji: '🍜',
    prompt: 'I will always share...',
    required: false,
  },
  {
    id: 'sunday-ritual',
    emoji: '☀️',
    prompt: 'My ideal Sunday morning looks like...',
    required: false,
  },
];

/**
 * Prompt every new user must answer when the catalog does not mark one as required.
 */
export const REQUIRED_SIGNUP_PROMPT_ID = 'hear-me-out';

export type PromptCatalogResponse = {
  prompts: PromptCatalogEntry[];
  requiredPromptId: string;
  fromFallback?: boolean;
};

/**
 * Finds the required prompt: the entry marked required, else the one with `requiredPromptId`,
 * else the first fallback prompt.
 * @param catalog - Prompt catalog.
 * @param requiredPromptId - Id the API named as required.
 * @returns The required catalog entry.
 */
export function getRequiredCatalogEntry(
  catalog: PromptCatalogEntry[],
  requiredPromptId: string = REQUIRED_SIGNUP_PROMPT_ID
): PromptCatalogEntry {
  return (
    catalog.find((entry) => entry.required) ||
    catalog.find((entry) => entry.id === requiredPromptId) ||
    FALLBACK_PROMPT_CATALOG[0]
  );
}

const FALLBACK_RESPONSE: PromptCatalogResponse = {
  prompts: FALLBACK_PROMPT_CATALOG,
  requiredPromptId: REQUIRED_SIGNUP_PROMPT_ID,
  fromFallback: true,
};

/**
 * Loads the public prompt catalog (`GET /auth/prompt-catalog`) for onboarding and settings.
 * Falls back to {@link FALLBACK_PROMPT_CATALOG} when the API is down or returns no prompts.
 * @returns The catalog and the id of the prompt every user must answer.
 */
export async function fetchPromptCatalog(): Promise<PromptCatalogResponse> {
  try {
    const response = await apiFetch('/auth/prompt-catalog');
    const data = (await response.json()) as {
      prompts?: PromptCatalogEntry[];
      requiredPromptId?: string;
    };
    const prompts = Array.isArray(data.prompts) ? data.prompts : [];
    if (!prompts.length) return FALLBACK_RESPONSE;
    return {
      prompts,
      requiredPromptId: data.requiredPromptId || REQUIRED_SIGNUP_PROMPT_ID,
    };
  } catch {
    return FALLBACK_RESPONSE;
  }
}

/**
 * Builds the survey `prompts` payload from answers keyed by catalog id, in catalog order.
 * Blank answers are skipped and at most `maxAnswers` are returned.
 * @param catalog - Prompt catalog.
 * @param answersById - Answers keyed by prompt id.
 * @param maxAnswers - Maximum number of answers to include.
 * @returns The prompt answers to send to the API.
 */
export function buildPromptAnswersPayload(
  catalog: PromptCatalogEntry[],
  answersById: Record<string, string>,
  maxAnswers: number = MAX_PROMPT_ANSWERS
): PromptAnswer[] {
  const out: PromptAnswer[] = [];
  for (const entry of catalog) {
    if (out.length >= maxAnswers) break;
    const answer = String(answersById[entry.id] || '').trim();
    if (!answer) continue;
    out.push({
      id: entry.id,
      emoji: entry.emoji,
      prompt: entry.prompt,
      answer,
    });
  }
  return out;
}
