/**
 * @fileoverview Token storage for native (Capacitor) builds, which cannot use the API's
 * cross-site cookies and send bearer tokens instead.
 */

import { isNativePlatform } from '../native/capacitor';

// WKWebView drops the API's cross-site cookies, so the native app keeps its own tokens.
const ACCESS_TOKEN_KEY = 'padpal.accessToken';
const REFRESH_TOKEN_KEY = 'padpal.refreshToken';

type TokenPayload = { accessToken?: unknown; refreshToken?: unknown };

/**
 * Whether this build authenticates with stored bearer tokens instead of cookies.
 * @returns True inside the Capacitor app.
 */
export function usesNativeAuth(): boolean {
  return isNativePlatform;
}

/**
 * Reads the stored access token on native builds.
 * @returns The access token, or null on web or when none is stored.
 */
export function getNativeAccessToken(): string | null {
  return usesNativeAuth() ? localStorage.getItem(ACCESS_TOKEN_KEY) : null;
}

/**
 * Reads the stored refresh token on native builds.
 * @returns The refresh token, or null on web or when none is stored.
 */
export function getNativeRefreshToken(): string | null {
  return usesNativeAuth() ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;
}

/**
 * Persists any string tokens found in an auth response body (native builds only).
 * @param payload - Parsed auth response containing `accessToken` and/or `refreshToken`.
 */
export function storeNativeTokens(payload: TokenPayload | null | undefined): void {
  if (!usesNativeAuth() || !payload) return;
  if (typeof payload.accessToken === 'string') {
    localStorage.setItem(ACCESS_TOKEN_KEY, payload.accessToken);
  }
  if (typeof payload.refreshToken === 'string') {
    localStorage.setItem(REFRESH_TOKEN_KEY, payload.refreshToken);
  }
}

/**
 * Removes both stored tokens (native builds only).
 */
export function clearNativeTokens(): void {
  if (!usesNativeAuth()) return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

/**
 * Marks the request as native and adds the bearer token unless an Authorization header is set.
 * @param headers - Headers to mutate.
 */
export function applyNativeAuthHeaders(headers: Headers): void {
  if (!usesNativeAuth()) return;
  headers.set('X-PadPal-Client', 'native');
  const accessToken = getNativeAccessToken();
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
}

/**
 * Whether a native session might exist, so the app can try `/auth/me` on launch.
 * @returns True when either token is stored.
 */
export function hasNativeSession(): boolean {
  return Boolean(getNativeAccessToken() || getNativeRefreshToken());
}
