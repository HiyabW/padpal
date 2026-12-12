import { isNativePlatform } from '../native/capacitor';

// WKWebView drops the API's cross-site cookies, so the native app keeps its own tokens.
const ACCESS_TOKEN_KEY = 'padpal.accessToken';
const REFRESH_TOKEN_KEY = 'padpal.refreshToken';

type TokenPayload = { accessToken?: unknown; refreshToken?: unknown };

export function usesNativeAuth(): boolean {
  return isNativePlatform;
}

export function getNativeAccessToken(): string | null {
  return usesNativeAuth() ? localStorage.getItem(ACCESS_TOKEN_KEY) : null;
}

export function getNativeRefreshToken(): string | null {
  return usesNativeAuth() ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;
}

export function storeNativeTokens(payload: TokenPayload | null | undefined): void {
  if (!usesNativeAuth() || !payload) return;
  if (typeof payload.accessToken === 'string') {
    localStorage.setItem(ACCESS_TOKEN_KEY, payload.accessToken);
  }
  if (typeof payload.refreshToken === 'string') {
    localStorage.setItem(REFRESH_TOKEN_KEY, payload.refreshToken);
  }
}

export function clearNativeTokens(): void {
  if (!usesNativeAuth()) return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function applyNativeAuthHeaders(headers: Headers): void {
  if (!usesNativeAuth()) return;
  headers.set('X-PadPal-Client', 'native');
  const accessToken = getNativeAccessToken();
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
}

export function hasNativeSession(): boolean {
  return Boolean(getNativeAccessToken() || getNativeRefreshToken());
}
