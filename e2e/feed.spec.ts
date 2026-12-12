/**
 * @fileoverview Feed swipe flows against the mocked API.
 */

import { expect, test } from '@playwright/test';
import { SAM, mockApi } from './support/mockApi';

test.describe('feed', () => {
  test('shows the ranked candidate for a signed-in user', async ({ page }) => {
    // Arrange
    await mockApi(page);

    // Act
    await page.goto('/feed');

    // Assert
    await expect(page.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();
    await expect(page.getByText(SAM.bio)).toBeVisible();
  });

  test('passing on a candidate saves a non-match and empties the stack', async ({ page }) => {
    // Arrange
    const calls = await mockApi(page);
    await page.goto('/feed');
    await expect(page.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act
    await page.getByRole('button', { name: 'Reject' }).click();

    // Assert
    await expect(page.getByText('no more candidates, come back later!')).toBeVisible();
    expect(calls.find((c) => c.path === '/match/saveMatch')?.body).toEqual({
      to: SAM._id,
      isAMatch: false,
    });
  });

  test('a mutual like shows the match celebration', async ({ page }) => {
    // Arrange
    const calls = await mockApi(page, {
      routes: { 'POST /match/getMatch': { body: { isAMatch: true } } },
    });
    await page.goto('/feed');
    await expect(page.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act
    await page.getByRole('button', { name: 'Match' }).click();

    // Assert
    await expect(page.getByRole('dialog', { name: "It's a match!" })).toBeVisible();
    expect(calls.find((c) => c.path === '/match/saveMatch')?.body).toEqual({
      to: SAM._id,
      isAMatch: true,
    });
  });

  test('preview mode renders the fixture card without the API', async ({ page }) => {
    // Arrange
    await mockApi(page, { signedIn: false });

    // Act
    await page.goto('/feed?preview=1');

    // Assert
    await expect(page.getByRole('heading', { name: 'Heyab, 26' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Instagram' })).toBeVisible();
  });
});
