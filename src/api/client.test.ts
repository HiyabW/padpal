import { apiFetch, ApiError, baseURL } from './client';

jest.mock('./socket', () => ({
  updateChatSocketAuth: jest.fn(),
}));

jest.mock('../navigation', () => ({
  appNavigate: jest.fn(),
}));

const { updateChatSocketAuth } = jest.requireMock('./socket') as {
  updateChatSocketAuth: jest.Mock;
};
const { appNavigate } = jest.requireMock('../navigation') as {
  appNavigate: jest.Mock;
};

function mockResponse({
  ok = true,
  status = 200,
  statusText = 'OK',
  jsonBody,
}: {
  ok?: boolean;
  status?: number;
  statusText?: string;
  jsonBody?: unknown;
}): Response {
  return {
    ok,
    status,
    statusText,
    json: async () => jsonBody,
  } as Response;
}

describe('apiFetch', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('sends JSON content-type and credentials on success', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(mockResponse({ ok: true, status: 200 }));

    const res = await apiFetch('/feed/', { method: 'POST', body: '{}' });

    expect(res.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      `${baseURL}/feed`,
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      })
    );
    const headers = (global.fetch as jest.Mock).mock.calls[0][1].headers as Headers;
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  test('omits Content-Type for FormData bodies so multipart boundary is set', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(mockResponse({ ok: true, status: 200 }));

    const body = new FormData();
    body.append('file', new Blob(['x']), 'pic.jpg');
    await apiFetch('/images/upload', { method: 'POST', body });

    const headers = (global.fetch as jest.Mock).mock.calls[0][1].headers as Headers;
    expect(headers.get('Content-Type')).toBeNull();
  });

  test('strips trailing slashes so same-origin /api proxies do not 405', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(mockResponse({ ok: true }));

    await apiFetch('/feed/');

    expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/feed`, expect.any(Object));
  });

  test('keeps query strings while still stripping a trailing slash on the path', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(mockResponse({ ok: true }));

    await apiFetch('/auth/username/available?username=taken_name');

    expect(global.fetch).toHaveBeenCalledWith(
      `${baseURL}/auth/username/available?username=taken_name`,
      expect.any(Object)
    );
  });

  test('normalizes paths without a leading slash', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(mockResponse({ ok: true }));

    await apiFetch('auth/me');

    expect(global.fetch).toHaveBeenCalledWith(
      `${baseURL}/auth/me`,
      expect.any(Object)
    );
  });

  test('does not refresh on 401 for public auth paths and returns the response', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      mockResponse({
        ok: false,
        status: 401,
        jsonBody: { message: 'bad credentials' },
      })
    );

    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: '{}',
    });

    expect(res.status).toBe(401);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(updateChatSocketAuth).not.toHaveBeenCalled();
    expect(appNavigate).not.toHaveBeenCalled();
  });

  test('retries once after a successful refresh on 401', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({ ok: false, status: 401 }))
      .mockResolvedValueOnce(mockResponse({ ok: true, status: 200 })) // refresh
      .mockResolvedValueOnce(mockResponse({ ok: true, status: 200 })); // retry

    const res = await apiFetch('/feed');

    expect(res.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      `${baseURL}/auth/refreshToken`,
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    );
    expect(updateChatSocketAuth).toHaveBeenCalled();
    expect(appNavigate).not.toHaveBeenCalled();
  });

  test('navigates home when refresh fails on a protected path', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({ ok: false, status: 401 }))
      .mockResolvedValueOnce(mockResponse({ ok: false, status: 401 })); // refresh fails

    const res = await apiFetch('/feed');

    expect(res.status).toBe(401);
    expect(appNavigate).toHaveBeenCalledWith('/', { replace: true });
  });

  test('does not navigate home when /auth/me refresh fails', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({ ok: false, status: 401 }))
      .mockResolvedValueOnce(mockResponse({ ok: false, status: 401 }));

    const res = await apiFetch('/auth/me');

    expect(res.status).toBe(401);
    expect(appNavigate).not.toHaveBeenCalled();
  });

  test('throws ApiError for non-ok protected responses', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      mockResponse({
        ok: false,
        status: 500,
        statusText: 'Server Error',
        jsonBody: { error: { message: 'boom' } },
      })
    );

    await expect(apiFetch('/feed/')).rejects.toMatchObject({
      name: 'ApiError',
      message: 'boom',
      status: 500,
      path: '/feed',
    } satisfies Partial<ApiError>);
  });
});
