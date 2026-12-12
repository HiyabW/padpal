/**
 * @fileoverview Tests for the PostHog wrapper: config loading, privacy options, identify/reset
 * queuing, URL scrubbing and flag subscriptions.
 */

import posthog from 'posthog-js';
import { apiFetch } from '../api/client';
import {
  identifyUser,
  initAnalytics,
  ingestHost,
  posthogOptions,
  readFlag,
  resetAnalytics,
  resetAnalyticsForTests,
  scrubUrl,
  subscribeToFlags,
  trackEvent,
} from './posthog';

jest.mock('../api/client', () => ({
  apiFetch: jest.fn(),
  baseURL: '/api',
}));

jest.mock('../native/capacitor', () => ({
  isNativePlatform: false,
  nativePlatform: 'web',
}));

jest.mock('posthog-js', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    register: jest.fn(),
    onFeatureFlags: jest.fn(),
    identify: jest.fn(),
    reset: jest.fn(),
    capture: jest.fn(),
    getFeatureFlag: jest.fn(),
  },
}));

const mockApiFetch = apiFetch as jest.Mock;
const mockPosthog = posthog as unknown as Record<string, jest.Mock>;

/**
 * Makes the config endpoint answer with the given body.
 * @param body - Config response.
 */
function serveConfig(body: { key: string | null; host: string | null }) {
  mockApiFetch.mockResolvedValue({ json: async () => body });
}

describe('analytics/posthog', () => {
  beforeEach(() => {
    resetAnalyticsForTests();
  });

  test('stays off when the API has no key', async () => {
    serveConfig({ key: null, host: null });
    await expect(initAnalytics()).resolves.toBeNull();
    expect(mockApiFetch).toHaveBeenCalledWith('/auth/analytics/config');
    expect(mockPosthog.init).not.toHaveBeenCalled();
  });

  test('stays off when the config request fails', async () => {
    mockApiFetch.mockRejectedValue(new Error('offline'));
    await expect(initAnalytics()).resolves.toBeNull();
    expect(readFlag('anything')).toBeUndefined();
  });

  test('initializes once with privacy-safe options and super properties', async () => {
    serveConfig({ key: 'phc_test', host: 'https://us.i.posthog.com' });
    const first = initAnalytics();
    const second = initAnalytics();
    expect(first).toBe(second);
    await first;

    expect(mockPosthog.init).toHaveBeenCalledTimes(1);
    const [key, options] = mockPosthog.init.mock.calls[0];
    expect(key).toBe('phc_test');
    expect(options).toMatchObject({
      api_host: '/ingest',
      ui_host: 'https://us.posthog.com',
      person_profiles: 'identified_only',
      mask_all_text: true,
      mask_all_element_attributes: true,
      capture_exceptions: true,
      session_recording: { maskAllInputs: true, maskTextSelector: '*' },
    });
    expect(mockPosthog.register).toHaveBeenCalledWith({ app: 'web', platform: 'web' });
  });

  test('queues identify and events made before init, then replays them', async () => {
    identifyUser('user-1');
    trackEvent('signup_started', { method: 'google' });
    expect(mockPosthog.identify).not.toHaveBeenCalled();

    serveConfig({ key: 'phc_test', host: 'https://us.i.posthog.com' });
    await initAnalytics();

    expect(mockPosthog.identify).toHaveBeenCalledWith('user-1');
    expect(mockPosthog.capture).toHaveBeenCalledWith('signup_started', { method: 'google' });
  });

  test('identifies a user once and resets only after someone was identified', async () => {
    serveConfig({ key: 'phc_test', host: 'https://us.i.posthog.com' });
    await initAnalytics();

    resetAnalytics();
    expect(mockPosthog.reset).not.toHaveBeenCalled();

    identifyUser('user-1');
    identifyUser('user-1');
    expect(mockPosthog.identify).toHaveBeenCalledTimes(1);

    resetAnalytics();
    expect(mockPosthog.reset).toHaveBeenCalledTimes(1);
  });

  test('notifies flag subscribers and reads flags from the client', async () => {
    serveConfig({ key: 'phc_test', host: 'https://us.i.posthog.com' });
    await initAnalytics();
    mockPosthog.getFeatureFlag.mockReturnValue('test');

    const listener = jest.fn();
    const unsubscribe = subscribeToFlags(listener);
    const onFlags = mockPosthog.onFeatureFlags.mock.calls[0][0];
    onFlags();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(readFlag('exp')).toBe('test');

    unsubscribe();
    onFlags();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('scrubs auth-looking query params and leaves other values alone', () => {
    expect(scrubUrl('https://padpal.app/x?token=abc&settings=1&code=9')).toBe(
      'https://padpal.app/x?settings=1'
    );
    expect(scrubUrl('https://padpal.app/feed')).toBe('https://padpal.app/feed');
    expect(scrubUrl('not a url?token=1')).toBe('not a url?token=1');
    expect(scrubUrl(42)).toBe(42);
  });

  test('before_send scrubs URL properties', () => {
    const { before_send: beforeSend } = posthogOptions('https://us.i.posthog.com');
    const scrub = beforeSend as (event: unknown) => { properties: Record<string, unknown> };
    const event = scrub({
      event: '$pageview',
      properties: { $current_url: 'https://padpal.app/?state=s&id_token=t', other: 1 },
    });
    expect(event.properties).toEqual({ $current_url: 'https://padpal.app/', other: 1 });
    expect(scrub(null)).toBeNull();
  });

  test('sends through the same-origin proxy on the hosted web app', () => {
    expect(ingestHost('https://us.i.posthog.com')).toBe('/ingest');
  });
});
