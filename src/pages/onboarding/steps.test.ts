import {
  ONBOARDING_STEPS,
  ageFromBirthday,
  formatBirthdayDisplay,
  isValidPhone,
  isValidUsername,
} from './steps';
import { buildSlimSurveyPayload } from './submit';
import type { OnboardingAnswers } from './types';

describe('slim onboarding steps (KAN-11 / KAN-67 / KAN-123 / KAN-125)', () => {
  test('defines twelve steps with unique ids including move-in + photos', () => {
    expect(ONBOARDING_STEPS).toHaveLength(12);
    const ids = ONBOARDING_STEPS.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('orders identity → birthday/move-in → prefs → photos → any fun prompt', () => {
    expect(ONBOARDING_STEPS.map((step) => step.id)).toEqual([
      'username',
      'phone',
      'phoneVerify',
      'age',
      'moveIn',
      'agePreferences',
      'gender',
      'genderPreferences',
      'city',
      'budget',
      'photos',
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

  test('builds slim survey payload with API range shapes and any catalog prompt', () => {
    const answers: OnboardingAnswers = {
      age: new Date(2000, 3, 9),
      agePreferences: { min: 21, max: 30 },
      city: ['Los Angeles, California'],
      neighborhoodId: '',
      budget: { min: 1000, max: 2200 },
      expectedMoveOut: new Date(2027, 5, 1),
      moveInFlexibilityMonths: 2,
      gender: 'Woman',
      genderPreferences: ['Women', 'Men'],
      username: '@Ada_Lovelace',
      phone: '6619772543',
      phoneCode: '',
      phoneVerified: true,
      verifiedPhone: '6619772543',
      photoUrls: ['https://cdn.example.com/a.jpg'],
      funPromptAnswer: 'quiet mornings and shared playlists',
      funPromptId: 'home-vibe',
      funPromptEmoji: '🏠',
      funPromptLabel: 'The vibe I want at home is...',
    };

    expect(buildSlimSurveyPayload(answers)).toEqual({
      age: String(ageFromBirthday(answers.age as Date)),
      agePreferences: [{ min: 21, max: 30 }],
      city: ['Los Angeles, California'],
      budget: [{ min: 1000, max: 2200 }],
      expectedMoveOut: '2027-06-01T00:00:00.000Z',
      moveInFlexibilityMonths: 2,
      gender: 'Woman',
      genderPreferences: ['Women', 'Men'],
      username: 'ada_lovelace',
      phone: '6619772543',
      prompts: [
        {
          id: 'home-vibe',
          emoji: '🏠',
          prompt: 'The vibe I want at home is...',
          answer: 'quiet mornings and shared playlists',
        },
      ],
    });
  });
});
