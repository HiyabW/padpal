/**
 * @fileoverview Mocked PadPal API for E2E specs. The production build calls the API at
 * `http://localhost:3007`; every request there is answered from a route table, and every other
 * off-site request (Ably, analytics, fonts) is aborted so tests never touch the network.
 */

import type { Page, Request } from '@playwright/test';

/** API origin baked into a plain `npm run build:prod`. */
export const API_ORIGIN = 'http://localhost:3007';

/** Signed-in user returned by `/auth/me`. */
export const ME = {
  id: 'me1',
  _id: 'me1',
  email: 'me@padpal.test',
  name: 'Alex',
  age: '26',
  gender: 'Woman',
};

/** Feed candidate returned by `/feed`. */
export const SAM = {
  _id: 'u2',
  email: 'sam@padpal.test',
  name: 'Sam',
  age: '27',
  gender: 'Woman',
  bio: 'Plant parent looking for a calm roommate.',
  hobbies: ['film'],
};

/** Chats payload returned by `/chat/getChats`. */
export const CHATS = {
  messages: {
    u2: {
      id: 'u2',
      name: 'Sam',
      pfp: '/sign-in/bubbles/card-0.jpeg',
      sortedMessages: [
        {
          _id: 'm1',
          from: 'u2',
          to: 'me1',
          message: 'Hey roomie!',
          date: '2026-12-09T20:00:00.000Z',
        },
      ],
      hasMore: false,
    },
  },
  matches: [],
};

/** A canned response: JSON body with an optional status (default 200). */
export type MockResponse = { status?: number; body: unknown };

/** Route table keyed by `METHOD /path`, e.g. `POST /match/saveMatch`. */
export type MockRoutes = Record<string, MockResponse | ((request: Request) => MockResponse)>;

/** Requests the app sent to the mocked API, in order. */
export type ApiCall = { method: string; path: string; body: unknown };

/**
 * Builds the default route table for a signed-in user, or a signed-out visitor.
 * @param signedIn - Whether `/auth/me` returns {@link ME}.
 * @returns The default routes.
 */
function defaultRoutes(signedIn: boolean): MockRoutes {
  return {
    'GET /auth/me': signedIn ? { body: { user: ME } } : { status: 401, body: {} },
    'POST /auth/refreshToken': signedIn ? { body: {} } : { status: 401, body: {} },
    'GET /auth/realtimeToken': { status: 503, body: {} },
    'POST /feed': {
      body: {
        compatibleUsers: { [SAM.email]: SAM },
        images: { [SAM.email]: [{ image: '/sign-in/bubbles/card-0.jpeg' }] },
      },
    },
    'POST /feed/getUser': {
      body: { user: ME, images: [{ image: '/sign-in/bubbles/card-1.jpeg' }] },
    },
    'POST /chat/getChats': { body: CHATS },
  };
}

/**
 * Parses a request's JSON body, if any.
 * @param request - The intercepted request.
 * @returns The parsed body, the raw text when it isn't JSON, or null.
 */
function readBody(request: Request): unknown {
  const raw = request.postData();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/**
 * Mocks the API for one page. Unlisted API routes answer `200 {}`.
 * @param page - The page under test.
 * @param options - `signedIn` (default true) and `routes` that override the defaults.
 * @returns A live list of the API calls the app made.
 */
export async function mockApi(
  page: Page,
  { signedIn = true, routes = {} }: { signedIn?: boolean; routes?: MockRoutes } = {},
): Promise<ApiCall[]> {
  const table: MockRoutes = { ...defaultRoutes(signedIn), ...routes };
  const calls: ApiCall[] = [];

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== API_ORIGIN) {
      if (url.hostname === 'localhost') return route.fallback();
      return route.abort();
    }
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const key = `${request.method()} ${path}`;
    calls.push({ method: request.method(), path, body: readBody(request) });
    const entry = table[key];
    const response = typeof entry === 'function' ? entry(request) : entry;
    return route.fulfill({
      status: response?.status ?? 200,
      contentType: 'application/json',
      body: JSON.stringify(response?.body ?? {}),
    });
  });

  return calls;
}
