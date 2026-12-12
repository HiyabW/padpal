/**
 * @fileoverview Bottom-nav navigation and the profile settings sheet.
 */

import { expect, test } from '@playwright/test';
import { mockApi } from './support/mockApi';

test.describe('navigation', () => {
  test('the bottom nav switches between feed, chat and profile', async ({ page }) => {
    // Arrange
    await mockApi(page);
    await page.goto('/feed');
    await expect(page.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act + Assert
    await page.getByRole('button', { name: 'Chat' }).click();
    await expect(page).toHaveURL(/\/chat$/);
    await expect(page.getByRole('heading', { name: 'Matches' })).toBeVisible();

    await page.getByRole('button', { name: 'Profile' }).click();
    await expect(page).toHaveURL(/\/viewProfile/);

    await page.getByRole('button', { name: 'Home' }).click();
    await expect(page).toHaveURL(/\/feed$/);
  });

  test('the settings sheet opens and closes from the profile', async ({ page }) => {
    // Arrange
    await mockApi(page, { signedIn: false });
    await page.goto('/viewProfile?preview=1');

    // Act
    await page.getByRole('button', { name: 'Open settings' }).click();

    // Assert
    await expect(page.getByRole('heading', { name: 'Settings and activity' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
    await page.getByRole('button', { name: 'Close settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings and activity' })).toBeHidden();
  });
});
