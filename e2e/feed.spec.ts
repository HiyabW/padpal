/**
 * @fileoverview Feed swipe flows against the mocked API.
 */

import { expect, test } from '@playwright/test';
import { SAM, mockApi } from './support/mockApi';

const RILEY = { ...SAM, _id: 'u3', email: 'riley@padpal.dev', name: 'Riley', age: '29' };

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

  test('the best-ranked candidate is in front, then the next one after a swipe', async ({ page }) => {
    // Arrange
    await mockApi(page, {
      routes: {
        'POST /feed': {
          body: {
            compatibleUsers: { [SAM.email]: SAM, [RILEY.email]: RILEY },
            images: {
              [SAM.email]: [{ image: '/sign-in/bubbles/card-0.jpeg' }],
              [RILEY.email]: [{ image: '/sign-in/bubbles/card-1.jpeg' }],
            },
          },
        },
      },
    });
    await page.goto('/feed');
    const frontCard = page.locator('.userFeedCardDiv--front');
    await expect(frontCard.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act
    await frontCard.getByRole('button', { name: 'Reject' }).click();

    // Assert
    await expect(frontCard.getByRole('heading', { name: 'Riley, 29' })).toBeVisible();
  });

  test('loads the next page when the stack runs low', async ({ page }) => {
    // Arrange
    const calls = await mockApi(page, {
      routes: {
        'POST /feed': (request) => {
          const body = request.postDataJSON() as { exclude?: string[] } | null;
          const next = Boolean(body?.exclude?.length);
          const person = next ? RILEY : SAM;
          return {
            body: {
              compatibleUsers: { [person.email]: person },
              images: { [person.email]: [{ image: '/sign-in/bubbles/card-0.jpeg' }] },
              hasMore: !next,
            },
          };
        },
      },
    });
    await page.goto('/feed');
    const frontCard = page.locator('.userFeedCardDiv--front');
    await expect(frontCard.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();

    // Act
    await frontCard.getByRole('button', { name: 'Reject' }).click();

    // Assert
    await expect(frontCard.getByRole('heading', { name: 'Riley, 29' })).toBeVisible();
    expect(calls.filter((c) => c.path === '/feed').map((c) => c.body)).toEqual([
      {},
      { exclude: [SAM._id] },
    ]);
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
  test('pulling down at the top of the card loads a fresh feed', async ({ page }) => {
    // Arrange
    const calls = await mockApi(page, {
      routes: {
        'POST /feed': (request) => {
          const body = request.postDataJSON() as { refresh?: boolean } | null;
          const person = body?.refresh ? RILEY : SAM;
          return {
            body: {
              compatibleUsers: { [person.email]: person },
              images: { [person.email]: [{ image: '/sign-in/bubbles/card-0.jpeg' }] },
            },
          };
        },
      },
    });
    await page.goto('/feed');
    const frontCard = page.locator('.userFeedCardDiv--front');
    await expect(frontCard.getByRole('heading', { name: 'Sam, 27' })).toBeVisible();
    const box = await frontCard.boundingBox();
    if (!box) throw new Error('front card not laid out');
    const x = box.x + box.width / 2;
    const y = box.y + 60;
    const cdp = await page.context().newCDPSession(page);

    // Act
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 10; step += 1) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y + step * 20 }],
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    // Assert
    await expect(frontCard.getByRole('heading', { name: 'Riley, 29' })).toBeVisible();
    expect(calls.filter((c) => c.path === '/feed').map((c) => c.body)).toContainEqual({
      refresh: true,
    });
  });
});
