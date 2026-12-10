import {
  FALLBACK_PROMPT_CATALOG,
  REQUIRED_SIGNUP_PROMPT_ID,
  buildPromptAnswersPayload,
  getRequiredCatalogEntry,
} from './prompts';

describe('prompt catalog helpers (KAN-67)', () => {
  test('fallback catalog includes required hear-me-out prompt', () => {
    expect(FALLBACK_PROMPT_CATALOG).toHaveLength(5);
    const required = getRequiredCatalogEntry(FALLBACK_PROMPT_CATALOG);
    expect(required.id).toBe(REQUIRED_SIGNUP_PROMPT_ID);
    expect(required.required).toBe(true);
    expect(required.prompt).toMatch(/hear me out/i);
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
