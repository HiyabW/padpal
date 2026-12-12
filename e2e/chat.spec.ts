/**
 * @fileoverview Chat list and thread flows against the mocked API.
 */

import { expect, test } from '@playwright/test';
import { mockApi } from './support/mockApi';

test.describe('chat', () => {
  test('lists conversations with their latest message', async ({ page }) => {
    // Arrange
    await mockApi(page);

    // Act
    await page.goto('/chat');

    // Assert
    await expect(page.getByRole('button', { name: 'Sam' })).toBeVisible();
    await expect(page.getByText('Hey roomie!')).toBeVisible();
  });

  test('sending a message posts it to the partner', async ({ page }) => {
    // Arrange
    const calls = await mockApi(page, {
      routes: {
        'POST /chat/sendMessage': (request) => {
          const { message, date } = request.postDataJSON();
          return { body: { _id: 'm2', from: 'me1', to: 'u2', message, date } };
        },
      },
    });
    await page.goto('/chat');
    await page.getByRole('button', { name: 'Sam' }).click();

    // Act
    const composer = page.getByRole('textbox', { name: /message/i });
    await composer.fill('Want to tour the place Saturday?');
    await composer.press('Enter');

    // Assert
    const room = page.getByRole('region', { name: 'Chat room' });
    await expect(room.getByText('Want to tour the place Saturday?')).toBeVisible();
    await expect
      .poll(() => calls.find((c) => c.path === '/chat/sendMessage')?.body)
      .toMatchObject({ message: 'Want to tour the place Saturday?' });
  });
});
