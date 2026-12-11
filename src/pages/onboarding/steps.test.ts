import {
  ONBOARDING_STEPS,
  ageFromBirthday,
  formatBirthdayDisplay,
  isValidPhone,
  isValidUsername,
} from './steps';
import { buildSlimSurveyPayload } from './submit';
import type { OnboardingAnswers } from './types';

describe('slim onboarding steps (KAN-11 / KAN-67)', () => {
  test('defines ten required steps with unique ids', () => {
    expect(ONBOARDING_STEPS).toHaveLength(10);
    const ids = ONBOARDING_STEPS.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('ends with required fun prompt after budget (KAN-67)', () => {
    expect(ONBOARDING_STEPS.map((step) => step.id)).toEqual([
      'username',
      'phone',
      'phoneVerify',
      'age',
      'agePreferences',
      'gender',
      'genderPreferences',
      'city',
      'budget',
      'funPrompt',
    ]);
  });

  test('computes age and birthday display', () => {
    const birthday = new Date(2000, 3, 9);
    expect(formatBirthdayDisplay(birthday)).toBe('04 / 09 / 2000');
    expect(ageFromBirthday(birthday)).toBeGreaterThanOrEqual(18);
  });

  test('validates username and phone', () => {
    expect(isValidUsername('ada_l')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('Ada')).toBe(false);
    expect(isValidPhone('6619772543')).toBe(true);
    expect(isValidPhone('0619772543')).toBe(false);
  });

  test('builds slim survey payload with required fun prompt', () => {
    const answers: OnboardingAnswers = {
      age: new Date(2000, 3, 9),
      agePreferences: { min: 21, max: 30 },
      city: ['Los Angeles, California'],
      neighborhoodId: '',
      budget: { min: 1000, max: 2200 },
      gender: 'Woman',
      genderPreferences: ['Women', 'Men'],
      username: '@Ada_Lovelace',
      phone: '6619772543',
      phoneCode: '',
      phoneVerified: true,
      verifiedPhone: '6619772543',
      funPromptAnswer: 'pineapple on pizza is elite',
      funPromptId: 'hear-me-out',
      funPromptEmoji: '🌶️',
      funPromptLabel: 'My biggest hear me out...',
    };

    expect(buildSlimSurveyPayload(answers)).toEqual({
      age: String(ageFromBirthday(answers.age as Date)),
      agePreferences: [21, 30],
      city: ['Los Angeles, California'],
      budget: { min: 1000, max: 2200 },
      gender: 'Woman',
      genderPreferences: ['Women', 'Men'],
      username: 'ada_lovelace',
      phone: '6619772543',
      prompts: [
        {
          id: 'hear-me-out',
          emoji: '🌶️',
          prompt: 'My biggest hear me out...',
          answer: 'pineapple on pizza is elite',
        },
      ],
    });
  });
});
