/**
 * @fileoverview PostHog analytics loads only when the API serves a project key, and then
 * identifies the signed-in user by internal id (KAN-194).
 */

import { gunzipSync } from 'zlib';
import { expect, test, type Page, type Request } from '@playwright/test';
import { ME, mockApi } from './support/mockApi';

const INGEST = 'https://ph.e2e.test';

/**
 * Reads a request body as text. The PostHog SDK sends gzip, or a `data=` form field holding
 * base64 JSON, depending on the endpoint and what the browser supports.
 * @param request - Intercepted request.
 * @returns The decoded body.
 */
function bodyText(request: Request): string {
  const raw = request.postDataBuffer();
  if (!raw) return '';
  try {
    return gunzipSync(raw).toString('utf8');
  } catch {
    const text = raw.toString('utf8');
    const form = new URLSearchParams(text).get('data');
    return form ? Buffer.from(form, 'base64').toString('utf8') : text;
  }
}

/**
 * Records the request bodies the page sends to the PostHog host (the mock aborts them).
 * @param page - The page under test.
 * @returns A live list of `{ url, body }`.
 */
function recordIngest(page: Page): Array<{ url: string; body: string }> {
  const sent: Array<{ url: string; body: string }> = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin === INGEST) {
      sent.push({ url: request.url(), body: bodyText(request) });
    }
  });
  return sent;
}

test.describe('analytics', () => {
  test('with a project key, the app loads flags for the signed-in user id', async ({ page }) => {
    // Arrange
    await mockApi(page, {
      routes: { 'GET /auth/analytics/config': { body: { key: 'phc_e2e', host: INGEST } } },
    });
    const sent = recordIngest(page);

    // Act
    await page.goto('/feed');

    // Assert
    await expect.poll(() => sent.some(({ url }) => url.includes('/flags'))).toBe(true);
    const flags = sent.find(({ url }) => url.includes('/flags'));
    expect(flags?.body).toContain('phc_e2e');
    await expect.poll(() => sent.some(({ body }) => body.includes(ME.id))).toBe(true);
    expect(sent.map(({ body }) => body).join('\n')).not.toContain(ME.email);
  });

  test('without a project key, nothing is sent to PostHog', async ({ page }) => {
    // Arrange
    await mockApi(page, {
      routes: { 'GET /auth/analytics/config': { body: { key: null, host: null } } },
    });
    const sent: string[] = [];
    page.on('request', (request) => {
      const { hostname, origin } = new URL(request.url());
      if (origin === INGEST || /(^|\.)posthog\.com$/.test(hostname)) sent.push(request.url());
    });

    // Act
    await page.goto('/feed');
    await expect(page.getByRole('navigation')).toBeVisible();

    // Assert
    expect(sent).toEqual([]);
  });
});
