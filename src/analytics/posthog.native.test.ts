/**
 * @fileoverview Native builds send PostHog events straight to the ingest host and tag the platform.
 */

import { ingestHost } from './posthog';

jest.mock('../api/client', () => ({
  apiFetch: jest.fn(),
  baseURL: 'https://padpal-api.vercel.app',
}));

jest.mock('../native/capacitor', () => ({
  isNativePlatform: true,
  nativePlatform: 'ios',
}));

describe('analytics/posthog on iOS', () => {
  test('uses the PostHog host directly, not the web proxy', () => {
    expect(ingestHost('https://us.i.posthog.com')).toBe('https://us.i.posthog.com');
  });
});
