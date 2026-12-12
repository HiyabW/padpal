import { apiFetch } from './client';
import { checkUsernameAvailable } from './username';

jest.mock('./client', () => ({ apiFetch: jest.fn() }));

const mockedFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

beforeEach(() => mockedFetch.mockReset());

describe('checkUsernameAvailable', () => {
  test('normalizes the username before asking the API', async () => {
    mockedFetch.mockResolvedValue({ ok: true, json: async () => ({ available: true }) } as Response);

    await expect(checkUsernameAvailable('@Alex.Moves ')).resolves.toBe(true);
    expect(mockedFetch).toHaveBeenCalledWith('/auth/username/available?username=alex.moves');
  });

  test('treats a missing flag as taken', async () => {
    mockedFetch.mockResolvedValue({ ok: true, json: async () => ({}) } as Response);
    await expect(checkUsernameAvailable('alex')).resolves.toBe(false);
  });

  test('throws when the lookup fails', async () => {
    mockedFetch.mockResolvedValue({ ok: false, json: async () => ({}) } as Response);
    await expect(checkUsernameAvailable('alex')).rejects.toThrow('Could not verify username');
  });
});
