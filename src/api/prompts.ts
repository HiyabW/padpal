import { apiFetch, ApiError } from './client';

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

/** At least one answered prompt to continue; never more than three at once. */
export const MIN_PROMPT_ANSWERS = 1;
export const MAX_PROMPT_ANSWERS = 3;

export function countAnsweredPrompts(
  answersById: Record<string, string>
): number {
  return Object.values(answersById).filter((value) =>
    Boolean(String(value || '').trim())
  ).length;
}

/** Matches palpal-api KAN-66 catalog so onboarding still works if the endpoint is down. */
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

export const REQUIRED_SIGNUP_PROMPT_ID = 'hear-me-out';

export type PromptCatalogResponse = {
  prompts: PromptCatalogEntry[];
  requiredPromptId: string;
  fromFallback?: boolean;
};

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

/**
 * GET /auth/prompt-catalog — public catalog for onboarding + settings.
 * Falls back to the known mockup list when the API is unavailable.
 */
export async function fetchPromptCatalog(): Promise<PromptCatalogResponse> {
  try {
    const response = await apiFetch('/auth/prompt-catalog');
    const data = (await response.json()) as {
      prompts?: PromptCatalogEntry[];
      requiredPromptId?: string;
    };
    const prompts = Array.isArray(data.prompts) ? data.prompts : [];
    if (!prompts.length) {
      return {
        prompts: FALLBACK_PROMPT_CATALOG,
        requiredPromptId: REQUIRED_SIGNUP_PROMPT_ID,
        fromFallback: true,
      };
    }
    return {
      prompts,
      requiredPromptId: data.requiredPromptId || REQUIRED_SIGNUP_PROMPT_ID,
    };
  } catch (error) {
    if (error instanceof ApiError || error instanceof Error) {
      return {
        prompts: FALLBACK_PROMPT_CATALOG,
        requiredPromptId: REQUIRED_SIGNUP_PROMPT_ID,
        fromFallback: true,
      };
    }
    return {
      prompts: FALLBACK_PROMPT_CATALOG,
      requiredPromptId: REQUIRED_SIGNUP_PROMPT_ID,
      fromFallback: true,
    };
  }
}

/** Build survey `prompts` payload from catalog ids → answers map (skips blanks). */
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
