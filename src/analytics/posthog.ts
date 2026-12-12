/**
 * @fileoverview PostHog product analytics for web and the iOS shell. Loads the SDK lazily once
 * the API says analytics is on, identifies users by internal id only, masks all page text in
 * autocapture and session replay, and queues calls made before the SDK is ready.
 */

import type { PostHog, CaptureResult, PostHogConfig } from 'posthog-js';
import { apiFetch, baseURL } from '../api/client';
import { isNativePlatform, nativePlatform } from '../native/capacitor';

export type AnalyticsConfig = { key: string | null; host: string | null };

const CONFIG_PATH = '/auth/analytics/config';
const WEB_PROXY_PATH = '/ingest';
const SENSITIVE_QUERY_KEYS = ['token', 'code', 'id_token', 'state', 'nonce'];
const URL_PROPERTIES = ['$current_url', '$referrer', '$initial_referrer'];

let client: PostHog | null = null;
let starting: Promise<PostHog | null> | null = null;
let identifiedId: string | null = null;
const pendingCalls: Array<(posthog: PostHog) => void> = [];
const flagListeners = new Set<() => void>();

/**
 * Removes auth-looking query parameters from a URL so they never reach PostHog.
 * @param value - URL string.
 * @returns The URL without sensitive parameters, or the input when it is not a URL.
 */
export function scrubUrl(value: unknown): unknown {
  if (typeof value !== 'string' || !value.includes('?')) return value;
  try {
    const url = new URL(value);
    SENSITIVE_QUERY_KEYS.forEach((key) => url.searchParams.delete(key));
    return url.toString();
  } catch {
    return value;
  }
}

/**
 * `before_send` hook: scrubs URL properties on every event.
 * @param event - Event about to be sent.
 * @returns The scrubbed event.
 */
function scrubEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event?.properties) return event;
  URL_PROPERTIES.forEach((key) => {
    if (key in event.properties) event.properties[key] = scrubUrl(event.properties[key]);
  });
  return event;
}

/**
 * Chooses where events go: the same-origin `/ingest` proxy on the hosted web app (so ad blockers
 * don't drop them), PostHog directly from native and local builds.
 * @param host - PostHog ingest host from the API.
 * @returns The `api_host` value.
 */
export function ingestHost(host: string): string {
  return !isNativePlatform && baseURL.startsWith('/') ? WEB_PROXY_PATH : host;
}

/**
 * Builds the SDK config.
 * @param host - PostHog ingest host, such as `https://us.i.posthog.com`.
 * @returns Config for `posthog.init`.
 */
export function posthogOptions(host: string): Partial<PostHogConfig> {
  return {
    api_host: ingestHost(host),
    ui_host: host.replace('.i.posthog.com', '.posthog.com'),
    defaults: '2026-08-30',
    person_profiles: 'identified_only',
    capture_pageview: 'history_change',
    capture_pageleave: true,
    capture_exceptions: true,
    autocapture: true,
    mask_all_text: true,
    mask_all_element_attributes: true,
    session_recording: { maskAllInputs: true, maskTextSelector: '*' },
    before_send: scrubEvent,
  };
}

/**
 * Runs a call now if the SDK is ready, otherwise once it is.
 * @param call - Function to run with the client.
 */
function withClient(call: (posthog: PostHog) => void) {
  if (client) call(client);
  else pendingCalls.push(call);
}

/**
 * Notifies feature flag subscribers.
 */
function notifyFlags() {
  flagListeners.forEach((listener) => listener());
}

/**
 * Loads config from the API and starts PostHog. Safe to call more than once; resolves to null
 * when analytics is off or fails to load, and the app keeps working either way.
 * @returns The PostHog client, or null.
 */
export function initAnalytics(): Promise<PostHog | null> {
  if (starting) return starting;
  starting = (async () => {
    try {
      const response = await apiFetch(CONFIG_PATH);
      const { key, host } = (await response.json()) as AnalyticsConfig;
      if (!key || !host) return null;
      const { default: posthog } = await import('posthog-js');
      posthog.init(key, posthogOptions(host));
      posthog.register({ app: 'web', platform: isNativePlatform ? nativePlatform : 'web' });
      posthog.onFeatureFlags(notifyFlags);
      client = posthog;
      pendingCalls.splice(0).forEach((call) => call(posthog));
      return posthog;
    } catch {
      return null;
    }
  })();
  return starting;
}

/**
 * Links this device to a signed-in user. Only the internal user id is sent.
 * @param userId - Internal user id.
 */
export function identifyUser(userId: string) {
  if (identifiedId === userId) return;
  identifiedId = userId;
  withClient((posthog) => posthog.identify(userId));
}

/**
 * Forgets the signed-in user after sign-out so the next person on this device starts fresh.
 */
export function resetAnalytics() {
  if (!identifiedId) return;
  identifiedId = null;
  withClient((posthog) => posthog.reset());
}

/**
 * Records a client-side event. Never pass names, emails, phone numbers or message text.
 * @param event - Event name in snake_case.
 * @param properties - Event properties.
 */
export function trackEvent(event: string, properties?: Record<string, unknown>) {
  withClient((posthog) => posthog.capture(event, properties));
}

/**
 * Subscribes to feature flag loads and changes.
 * @param listener - Called whenever flags change.
 * @returns Unsubscribe function.
 */
export function subscribeToFlags(listener: () => void): () => void {
  flagListeners.add(listener);
  return () => {
    flagListeners.delete(listener);
  };
}

/**
 * Reads a feature flag. Reading counts as an exposure for experiments.
 * @param key - Flag key.
 * @returns The variant key, `true`/`false`, or undefined before flags load.
 */
export function readFlag(key: string): string | boolean | undefined {
  return client?.getFeatureFlag(key);
}

/**
 * Resets module state between tests.
 */
export function resetAnalyticsForTests() {
  client = null;
  starting = null;
  identifiedId = null;
  pendingCalls.length = 0;
  flagListeners.clear();
}
