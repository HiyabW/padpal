import { fetchSocketAuth } from './socket';

jest.mock('./client', () => ({
  apiFetch: jest.fn(),
  baseURL: 'http://localhost:3007',
}));

const { apiFetch } = jest.requireMock('./client') as { apiFetch: jest.Mock };

describe('fetchSocketAuth', () => {
  beforeEach(() => apiFetch.mockReset());

  it('returns the socket token from the API', async () => {
    apiFetch.mockResolvedValue({ ok: true, json: async () => ({ token: 'abc' }) });
    await expect(fetchSocketAuth()).resolves.toEqual({ token: 'abc' });
    expect(apiFetch).toHaveBeenCalledWith('/auth/socketToken');
  });

  it('falls back to no token when the request fails', async () => {
    apiFetch.mockResolvedValueOnce({ ok: false, status: 401 });
    await expect(fetchSocketAuth()).resolves.toEqual({});
    apiFetch.mockRejectedValueOnce(new Error('offline'));
    await expect(fetchSocketAuth()).resolves.toEqual({});
  });
});
