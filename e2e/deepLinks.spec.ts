/**
 * @fileoverview Shared profile links (KAN-166): the share button's URL and the universal link
 * handler the iOS shell calls, against the mocked API.
 */

import { expect, test } from '@playwright/test';
import { SAM, mockApi } from './support/mockApi';

const PUBLIC_WEB_ORIGIN = 'https://padpal-web.vercel.app';

test.describe('shared profile links', () => {
  test('sharing a feed card shares a link to that profile', async ({ page, baseURL }) => {
    // Arrange
    await mockApi(page);
    await page.addInitScript(() => {
      const shared: ShareData[] = [];
      (window as unknown as { __shared: ShareData[] }).__shared = shared;
      navigator.share = async (data?: ShareData) => {
        if (data) shared.push(data);
      };
    });
    await page.goto('/feed');
    await expect(page.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act
    await page.getByRole('button', { name: `Share ${SAM.name}` }).click();

    // Assert
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __shared: ShareData[] }).__shared))
      .toEqual([expect.objectContaining({ url: `${baseURL}/viewProfile?id=${SAM._id}` })]);
  });

  test('a universal link from the iOS shell opens the shared profile in-app', async ({ page }) => {
    // Arrange
    await mockApi(page);
    await page.goto('/feed');
    await expect(page.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act
    const received = await page.evaluate(
      (url) => window.__padpalOpenUrl?.(url),
      `${PUBLIC_WEB_ORIGIN}/viewProfile?id=${SAM._id}`
    );

    // Assert
    expect(received).toBe(true);
    await expect(page).toHaveURL(new RegExp(`/viewProfile\\?id=${SAM._id}$`));
  });

  test('links to other hosts or pages are ignored', async ({ page }) => {
    // Arrange
    await mockApi(page);
    await page.goto('/feed');
    await expect(page.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act
    const received = await page.evaluate(() => [
      window.__padpalOpenUrl?.('https://evil.example/viewProfile?id=x'),
      window.__padpalOpenUrl?.('https://padpal-web.vercel.app/chat'),
    ]);

    // Assert
    expect(received).toEqual([true, true]);
    await expect(page).toHaveURL(/\/feed$/);
  });
});
