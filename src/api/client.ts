/**
 * @fileoverview Fetch wrapper for the PadPal API: normalizes paths, sends cookies or native
 * bearer tokens, refreshes an expired session once, and throws {@link ApiError} on failures.
 */

import { updateChatSocketAuth } from './socket';
import { appNavigate } from '../navigation';
import {
  applyNativeAuthHeaders,
  clearNativeTokens,
  getNativeRefreshToken,
  storeNativeTokens,
  usesNativeAuth,
} from './nativeAuth';
import type { ApiErrorBody, ApiFetchOptions } from './types';

// DefinePlugin inlines this at build time; a `typeof process` guard always failed in browsers.
export const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3007';

const AUTH_PATHS_NO_REFRESH = [
  '/auth/login',
  '/auth/register',
  '/auth/refreshToken',
  '/auth/sso',
  '/auth/sso/config',
  '/auth/analytics/config',
];
const TOKEN_ISSUING_PATHS = ['/auth/login', '/auth/register', '/auth/sso'];
const SESSION_ENDING_PATHS = ['/auth/logout', '/auth/deleteAccount'];

/**
 * Error thrown for non-2xx API responses, carrying the HTTP status and parsed error body.
 */
export class ApiError extends Error {
  status?: number;
  statusText?: string;
  body: ApiErrorBody | null;
  path?: string;

  /**
   * Creates an API error.
   * @param message - Human-readable error message.
   * @param details - Response status, status text, parsed body and request path.
   */
  constructor(
    message: string,
    {
      status,
      statusText,
      body = null,
      path,
    }: {
      status?: number;
      statusText?: string;
      body?: ApiErrorBody | null;
      path?: string;
    } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.body = body;
    this.path = path;
  }
}

/**
 * Ensures a leading slash and strips a trailing slash from the pathname, keeping the query string.
 * @param path - Request path, with or without a leading slash or query.
 * @returns The normalized path.
 */
function normalizePath(path: string): string {
  const withLeadingSlash = path.startsWith('/') ? path : `/${path}`;
  const queryIndex = withLeadingSlash.indexOf('?');
  const pathname =
    queryIndex === -1 ? withLeadingSlash : withLeadingSlash.slice(0, queryIndex);
  const query = queryIndex === -1 ? '' : withLeadingSlash.slice(queryIndex);
  // Strip trailing slash so same-origin /api rewrites hit Express routes
  // (Vercel static hosting returns 405 for POST /api/feed/).
  const trimmed =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;
  return `${trimmed}${query}`;
}

/**
 * Checks whether a path is a sign-in or token endpoint that must not trigger a refresh retry.
 * @param path - Request path.
 * @returns True for login, register and refresh endpoints.
 */
function isPublicAuthPath(path: string): boolean {
  return AUTH_PATHS_NO_REFRESH.includes(normalizePath(path).split('?')[0]);
}

/**
 * Reads a JSON error body, tolerating empty or non-JSON responses.
 * @param response - Failed fetch response.
 * @returns The parsed body, or null when it is not JSON.
 */
async function parseErrorBody(response: Response): Promise<ApiErrorBody | null> {
  try {
    return (await response.json()) as ApiErrorBody;
  } catch {
    return null;
  }
}

/**
 * Passes successful (and public auth) responses through and throws for everything else.
 * @param response - Fetch response.
 * @param path - Request path, used in the error.
 * @returns The same response when it may be consumed by the caller.
 */
async function throwIfNotOk(response: Response, path: string): Promise<Response> {
  if (response.ok || isPublicAuthPath(path)) {
    return response;
  }

  const body = await parseErrorBody(response);
  const message =
    body?.error?.message ||
    body?.message ||
    `Request failed with status ${response.status}`;

  throw new ApiError(message, {
    status: response.status,
    statusText: response.statusText,
    body,
    path: normalizePath(path),
  });
}

/**
 * Exchanges the refresh token for a new access token (cookie on web, body on native).
 * @returns True when the session was refreshed, false when the user must sign in again.
 */
async function refreshAccessToken(): Promise<boolean> {
  try {
    const native = usesNativeAuth();
    const headers = new Headers();
    applyNativeAuthHeaders(headers);
    headers.delete('Authorization');
    if (native) headers.set('Content-Type', 'application/json');
    const res = await fetch(`${baseURL}/auth/refreshToken`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: native ? JSON.stringify({ refreshToken: getNativeRefreshToken() }) : undefined,
    });
    if (!res.ok) throw new Error('Refresh failed');
    if (native) storeNativeTokens(await res.json());
    updateChatSocketAuth();
    return true;
  } catch {
    clearNativeTokens();
    return false;
  }
}

/**
 * Stores tokens issued by login/register and clears them on logout/delete on native builds.
 * @param res - Fetch response.
 * @param path - Normalized request path.
 * @returns Resolves once tokens are stored or cleared.
 */
async function captureNativeTokens(res: Response, path: string): Promise<void> {
  if (!usesNativeAuth()) return;
  const pathname = path.split('?')[0];
  if (res.ok && TOKEN_ISSUING_PATHS.includes(pathname)) {
    try {
      storeNativeTokens(await res.clone().json());
    } catch {
      // Non-JSON body: nothing to store.
    }
  }
  if (SESSION_ENDING_PATHS.includes(pathname)) {
    clearNativeTokens();
  }
}

/**
 * Builds request headers: JSON content type unless the body is FormData, plus native auth headers.
 * @param options - Request options passed to {@link apiFetch}.
 * @returns The headers to send.
 */
function buildHeaders(options: ApiFetchOptions): Headers {
  const headers = new Headers(options.headers || undefined);
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  // FormData must set its own multipart boundary — do not force JSON.
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (isFormData) {
    headers.delete('Content-Type');
  }

  applyNativeAuthHeaders(headers);

  return headers;
}

/**
 * Calls the PadPal API with credentials, retrying once after a token refresh on 401.
 * Redirects to the landing page when the session cannot be refreshed (except for `/auth/me`).
 * @param path - API path such as `/feed` or `feed?limit=10`.
 * @param options - Fetch options; `body` may be a JSON string or FormData.
 * @returns The successful response (or the 401 response when refresh failed).
 */
export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<Response> {
  const normalizedPath = normalizePath(path);
  const headers = buildHeaders(options);

  let res = await fetch(`${baseURL}${normalizedPath}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const canRetryWithRefresh =
    res.status === 401 && !isPublicAuthPath(normalizedPath);

  if (canRetryWithRefresh) {
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      if (normalizedPath !== '/auth/me') {
        appNavigate('/', { replace: true });
      }
      return res;
    }
    res = await fetch(`${baseURL}${normalizedPath}`, {
      ...options,
      credentials: 'include',
      headers: buildHeaders(options),
    });
  }

  await captureNativeTokens(res, normalizedPath);
  return throwIfNotOk(res, normalizedPath);
}

export default apiFetch;
