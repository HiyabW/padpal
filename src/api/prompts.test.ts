import {
  FALLBACK_PROMPT_CATALOG,
  REQUIRED_SIGNUP_PROMPT_ID,
  buildPromptAnswersPayload,
  getRequiredCatalogEntry,
} from './prompts';

describe('prompt catalog helpers (KAN-67 / KAN-123)', () => {
  test('fallback catalog lists hear-me-out as a default choice, not hard-required', () => {
    expect(FALLBACK_PROMPT_CATALOG).toHaveLength(5);
    expect(FALLBACK_PROMPT_CATALOG.every((entry) => entry.required === false)).toBe(
      true
    );
    const defaultEntry = getRequiredCatalogEntry(FALLBACK_PROMPT_CATALOG);
    expect(defaultEntry.id).toBe(REQUIRED_SIGNUP_PROMPT_ID);
    expect(defaultEntry.prompt).toMatch(/hear me out/i);
  });

  test('buildPromptAnswersPayload skips blanks and keeps catalog metadata', () => {
    const payload = buildPromptAnswersPayload(FALLBACK_PROMPT_CATALOG, {
      'hear-me-out': '  hot takes welcome  ',
      'home-vibe': '',
      'green-flag': 'does the dishes',
    });

    expect(payload).toEqual([
      {
        id: 'hear-me-out',
        emoji: '🌶️',
        prompt: 'My biggest hear me out...',
        answer: 'hot takes welcome',
      },
      {
        id: 'green-flag',
        emoji: '✨',
        prompt: 'A green flag in a roommate is...',
        answer: 'does the dishes',
      },
    ]);
  });
});
