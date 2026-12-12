import { apiFetch } from './client';

jest.mock('../native/capacitor', () => ({ isNativePlatform: true }));
jest.mock('./socket', () => ({ updateChatSocketAuth: jest.fn() }));
jest.mock('../navigation', () => ({ appNavigate: jest.fn() }));

function jsonResponse(status: number, body: unknown = {}): Response {
  const res = {
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    json: async () => body,
  } as Response;
  (res as { clone: () => Response }).clone = () => res;
  return res;
}

function sentHeaders(call: number): Headers {
  return (global.fetch as jest.Mock).mock.calls[call][1].headers as Headers;
}

describe('apiFetch on the native app', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('stores tokens from login and sends them as a bearer header', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse(200, { id: 'u1', accessToken: 'a1', refreshToken: 'r1' }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 'u1' }));

    await apiFetch('/auth/login', { method: 'POST', body: '{}' });
    expect(sentHeaders(0).get('X-PadPal-Client')).toBe('native');
    expect(localStorage.getItem('padpal.accessToken')).toBe('a1');

    await apiFetch('/auth/me');
    expect(sentHeaders(1).get('Authorization')).toBe('Bearer a1');
  });

  test('refreshes with the stored refresh token and retries with the new access token', async () => {
    localStorage.setItem('padpal.accessToken', 'old');
    localStorage.setItem('padpal.refreshToken', 'r1');
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(200, { ok: true, accessToken: 'new', refreshToken: 'r2' }))
      .mockResolvedValueOnce(jsonResponse(200, []));

    const res = await apiFetch('/feed');
    expect(res.status).toBe(200);

    const refreshInit = (global.fetch as jest.Mock).mock.calls[1][1];
    expect(JSON.parse(refreshInit.body)).toEqual({ refreshToken: 'r1' });
    expect(sentHeaders(2).get('Authorization')).toBe('Bearer new');
    expect(localStorage.getItem('padpal.refreshToken')).toBe('r2');
  });

  test('clears tokens when refresh fails and on logout', async () => {
    localStorage.setItem('padpal.accessToken', 'old');
    localStorage.setItem('padpal.refreshToken', 'bad');
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(401));
    await apiFetch('/auth/me');
    expect(localStorage.getItem('padpal.refreshToken')).toBeNull();

    localStorage.setItem('padpal.accessToken', 'a');
    (global.fetch as jest.Mock).mockResolvedValueOnce(jsonResponse(200));
    await apiFetch('/auth/logout', { method: 'DELETE' });
    expect(localStorage.getItem('padpal.accessToken')).toBeNull();
  });
});
