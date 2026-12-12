/**
 * @fileoverview Google sign-in entry point and onboarding prefill (KAN-182, KAN-193).
 */

import { expect, test } from '@playwright/test';
import { ME, mockApi } from './support/mockApi';

test.describe('Google sign-up', () => {
  test('the landing page shows Continue with Google when it is switched on', async ({ page }) => {
    // Arrange
    await mockApi(page, {
      signedIn: false,
      routes: {
        'GET /auth/sso/config': { body: { apple: null, google: { clientId: 'web.apps.googleusercontent.com' } } },
      },
    });

    // Act
    await page.goto('/');

    // Assert
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Apple' })).toHaveCount(0);
  });

  test('onboarding starts at a prefilled username for an account with no phone', async ({ page }) => {
    // Arrange
    const ssoUser = { ...ME, gender: undefined, isOnboarded: false, name: 'Sam Lee', phone: undefined };
    const calls = await mockApi(page, {
      routes: {
        'GET /auth/me': { body: { user: ssoUser } },
        'POST /auth/prefill': { body: { username: 'sam_lee', photoUrl: null } },
      },
    });

    // Act
    await page.goto('/survey');

    // Assert
    await expect(page.getByRole('heading', { name: 'Pick a username' })).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveValue(/sam_lee/);
    expect(calls.filter((c) => c.path === '/auth/prefill')).toHaveLength(1);
  });
});
