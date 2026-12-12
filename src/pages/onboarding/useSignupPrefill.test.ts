/**
 * @fileoverview Unit tests for onboarding prefill (KAN-193).
 */

import { renderHook, waitFor } from '@testing-library/react';
import { applySignupPrefill, useSignupPrefill } from './useSignupPrefill';
import type { OnboardingAnswers } from './types';

const mockApiFetch = jest.fn();

jest.mock('../../api/client', () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

const EMPTY = { username: '', photoUrls: [] } as unknown as OnboardingAnswers;

describe('applySignupPrefill', () => {
  test('fills an empty username and photo list', () => {
    const result = applySignupPrefill(EMPTY, { username: 'sam_lee', photoUrl: 'https://blob/p.jpg' });
    expect(result.username).toBe('sam_lee');
    expect(result.photoUrls).toEqual(['https://blob/p.jpg']);
  });

  test('never overwrites what the person already entered', () => {
    const filled = { username: 'mine', photoUrls: ['https://blob/a.jpg'] } as OnboardingAnswers;
    const result = applySignupPrefill(filled, { username: 'sam_lee', photoUrl: 'https://blob/p.jpg' });
    expect(result.username).toBe('mine');
    expect(result.photoUrls).toEqual(['https://blob/a.jpg']);
  });

  test('leaves answers alone when there are no suggestions', () => {
    const result = applySignupPrefill(EMPTY, { username: null, photoUrl: null });
    expect(result.username).toBe('');
    expect(result.photoUrls).toEqual([]);
  });
});

describe('useSignupPrefill', () => {
  beforeEach(() => mockApiFetch.mockReset());

  test('requests prefill once when enabled and merges it', async () => {
    mockApiFetch.mockResolvedValue({
      json: () => Promise.resolve({ username: 'sam_lee', photoUrl: null }),
    });
    let answers = EMPTY;
    const setAnswers = jest.fn((update) => {
      answers = typeof update === 'function' ? update(answers) : update;
    });

    const { rerender } = renderHook(({ enabled }) => useSignupPrefill(enabled, setAnswers), {
      initialProps: { enabled: true },
    });
    rerender({ enabled: true });

    await waitFor(() => expect(answers.username).toBe('sam_lee'));
    expect(mockApiFetch).toHaveBeenCalledTimes(1);
    expect(mockApiFetch).toHaveBeenCalledWith('/auth/prefill', { method: 'POST' });
  });

  test('does nothing while disabled and survives a failed request', async () => {
    const setAnswers = jest.fn();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { rerender } = renderHook(({ enabled }) => useSignupPrefill(enabled, setAnswers), {
      initialProps: { enabled: false },
    });
    expect(mockApiFetch).not.toHaveBeenCalled();

    mockApiFetch.mockRejectedValue(new Error('offline'));
    rerender({ enabled: true });

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(setAnswers).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
