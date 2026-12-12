import { apiFetch } from '../../api/client';
import {
  saveOnboardingPhotos,
  sendPhoneCode,
  submitSlimSurvey,
  verifyPhoneCode,
} from './submit';
import type { OnboardingAnswers } from './types';

jest.mock('../../api/client', () => ({ apiFetch: jest.fn() }));

const mockedFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

function jsonResponse(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as Response;
}

function nextYear(): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date;
}

const ANSWERS: OnboardingAnswers = {
  age: new Date(2000, 3, 9),
  agePreferences: { min: 21, max: 30 },
  city: ['Los Angeles'],
  neighborhoodId: '',
  budget: { min: 1000, max: 2000 },
  expectedMoveOut: nextYear(),
  moveInFlexibilityMonths: 2,
  gender: 'Woman',
  genderPreferences: ['Woman'],
  username: '@AlexMoves',
  phone: '5555550100',
  phoneCode: '',
  phoneVerified: true,
  verifiedPhone: '5555550100',
  photoUrls: ['https://cdn.test/a.jpg'],
  funPromptAnswers: { 'hear-me-out': 'pineapple pizza' },
};

beforeEach(() => mockedFetch.mockReset());

describe('saveOnboardingPhotos', () => {
  test('patches the profile with the non-empty photo URLs', async () => {
    // Arrange
    mockedFetch.mockResolvedValue(jsonResponse({}));

    // Act
    await saveOnboardingPhotos(['https://cdn.test/a.jpg', '']);

    // Assert
    expect(mockedFetch).toHaveBeenCalledWith('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ images: ['https://cdn.test/a.jpg'] }),
    });
  });

  test('rejects without calling the API when no photo was uploaded', async () => {
    await expect(saveOnboardingPhotos(['', ''])).rejects.toThrow(/at least 1 photo/i);
    expect(mockedFetch).not.toHaveBeenCalled();
  });

  test('rejects more photos than the limit', async () => {
    const urls = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => `https://cdn.test/${n}.jpg`);
    await expect(saveOnboardingPhotos(urls)).rejects.toThrow(/up to/i);
    expect(mockedFetch).not.toHaveBeenCalled();
  });

  test('surfaces the API error message when saving fails', async () => {
    mockedFetch.mockResolvedValue(jsonResponse({ error: { message: 'Bad image URL' } }, false));
    await expect(saveOnboardingPhotos(['https://cdn.test/a.jpg'])).rejects.toThrow('Bad image URL');
  });
});

describe('phone verification', () => {
  test('sendPhoneCode returns the API body, e.g. mock mode', async () => {
    mockedFetch.mockResolvedValue(jsonResponse({ mock: true }));

    await expect(sendPhoneCode('5555550100')).resolves.toEqual({ mock: true });
    expect(mockedFetch).toHaveBeenCalledWith('/auth/phone/send-code', {
      method: 'POST',
      body: JSON.stringify({ phone: '5555550100' }),
    });
  });

  test('sendPhoneCode uses a top-level message when the error has no nested one', async () => {
    mockedFetch.mockResolvedValue(jsonResponse({ message: 'Too many attempts' }, false));
    await expect(sendPhoneCode('5555550100')).rejects.toThrow('Too many attempts');
  });

  test('verifyPhoneCode falls back to a generic message when the body is not JSON', async () => {
    mockedFetch.mockResolvedValue({
      ok: false,
      json: async () => {
        throw new SyntaxError('not json');
      },
    } as unknown as Response);
    await expect(verifyPhoneCode('5555550100', '123456')).rejects.toThrow('Could not verify code');
  });
});

describe('submitSlimSurvey', () => {
  test('saves the survey, then the photos', async () => {
    // Arrange
    mockedFetch.mockResolvedValue(jsonResponse({}));

    // Act
    await submitSlimSurvey(ANSWERS);

    // Assert
    expect(mockedFetch.mock.calls.map(([path]) => path)).toEqual(['/auth/survey', '/auth/profile']);
    const surveyBody = JSON.parse(String(mockedFetch.mock.calls[0][1]?.body));
    expect(surveyBody.username).toBe('alexmoves');
    expect(surveyBody.city).toEqual(['Los Angeles']);
  });

  test('does not save photos when the survey is rejected', async () => {
    mockedFetch.mockResolvedValueOnce(jsonResponse({ error: { message: 'Username taken' } }, false));

    await expect(submitSlimSurvey(ANSWERS)).rejects.toThrow('Username taken');
    expect(mockedFetch).toHaveBeenCalledTimes(1);
  });

  test('validates before calling the API', async () => {
    await expect(submitSlimSurvey({ ...ANSWERS, age: null })).rejects.toThrow(/birthday/i);
    expect(mockedFetch).not.toHaveBeenCalled();
  });
});
