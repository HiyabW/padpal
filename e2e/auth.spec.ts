/**
 * @fileoverview Landing and log-in flows against the mocked API.
 */

import { expect, test } from '@playwright/test';
import { ME, mockApi } from './support/mockApi';

test.describe('landing and log in', () => {
  test('signed-out visitors land on the welcome screen', async ({ page }) => {
    // Arrange
    await mockApi(page, { signedIn: false });

    // Act
    await page.goto('/feed');

    // Assert
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('button', { name: 'Sign Up' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log In' })).toBeVisible();
  });

  test('logging in with a username opens the feed', async ({ page }) => {
    // Arrange
    let loggedIn = false;
    const calls = await mockApi(page, {
      signedIn: false,
      routes: {
        'GET /auth/me': () => (loggedIn ? { body: { user: ME } } : { status: 401, body: {} }),
        'POST /auth/login': () => {
          loggedIn = true;
          return { body: { id: ME.id, gender: ME.gender } };
        },
      },
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Log In' }).click();
    await page.getByRole('tab', { name: 'Username' }).click();

    // Act
    await page.getByLabel('Username').fill('alexmoves');
    await page.getByLabel('Password', { exact: true }).fill('correct-horse');
    await page.getByRole('button', { name: 'Log In' }).click();

    // Assert
    await expect(page).toHaveURL(/\/feed$/);
    await expect(page.getByRole('heading', { name: /Sam/ })).toBeVisible();
    expect(calls.find((c) => c.path === '/auth/login')?.body).toEqual({
      login: 'alexmoves',
      password: 'correct-horse',
    });
  });

  test('a rejected log in shows the API error and stays on the form', async ({ page }) => {
    // Arrange
    await mockApi(page, {
      signedIn: false,
      routes: {
        'POST /auth/login': {
          status: 401,
          body: { error: { message: 'Username or password is incorrect' } },
        },
      },
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Log In' }).click();
    await page.getByRole('tab', { name: 'Username' }).click();

    // Act
    await page.getByLabel('Username').fill('alexmoves');
    await page.getByLabel('Password', { exact: true }).fill('wrong');
    await page.getByRole('button', { name: 'Log In' }).click();

    // Assert
    await expect(page.getByText('Username or password is incorrect')).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });
});
