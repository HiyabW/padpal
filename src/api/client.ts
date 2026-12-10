import { updateChatSocketAuth } from './socket';
import { appNavigate } from '../navigation';
import type { ApiErrorBody, ApiFetchOptions } from './types';

// DefinePlugin inlines this at build time; a `typeof process` guard always failed in browsers.
export const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3007';

const AUTH_PATHS_NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refreshToken'];

export class ApiError extends Error {
  status?: number;
  statusText?: string;
  body: ApiErrorBody | null;
  path?: string;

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

function normalizePath(path: string): string {
  const withLeadingSlash = path.startsWith('/') ? path : `/${path}`;
  const withoutQuery = withLeadingSlash.split('?')[0];
  // Strip trailing slash so same-origin /api rewrites hit Express routes
  // (Vercel static hosting returns 405 for POST /api/feed/).
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}

function isPublicAuthPath(path: string): boolean {
  return AUTH_PATHS_NO_REFRESH.includes(normalizePath(path));
}

async function parseErrorBody(response: Response): Promise<ApiErrorBody | null> {
  try {
    return (await response.json()) as ApiErrorBody;
  } catch {
    return null;
  }
}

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

async function refreshAccessToken(): Promise<boolean> {
  try {
    const res = await fetch(`${baseURL}/auth/refreshToken`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Refresh failed');
    updateChatSocketAuth();
    return true;
  } catch {
    return false;
  }
}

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

  return headers;
}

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
      headers,
    });
  }

  return throwIfNotOk(res, normalizedPath);
}

export default apiFetch;
