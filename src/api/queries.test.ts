import { apiFetch } from './client';
import { fetchFeed, fetchFeedPage, fetchOwnProfile, fetchProfile } from './queries';

jest.mock('./client', () => ({ apiFetch: jest.fn(), baseURL: 'https://api.test' }));

const mockedFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

function respondWith(body: unknown) {
  mockedFetch.mockResolvedValue({ ok: true, json: async () => body } as Response);
}

beforeEach(() => mockedFetch.mockReset());

describe('fetchFeed', () => {
  test('returns candidates with each one\'s images normalized', async () => {
    // Arrange
    respondWith({
      compatibleUsers: { 'sam@test': { email: 'sam@test', name: 'Sam' } },
      images: { 'sam@test': ['uploads/a.jpg', { url: 'https://cdn.test/b.jpg' }, null] },
    });

    // Act
    const feed = await fetchFeed();

    // Assert
    expect(mockedFetch).toHaveBeenCalledWith('/feed/', { method: 'POST', body: '{}' });
    expect(feed.users['sam@test'].name).toBe('Sam');
    expect(feed.images['sam@test'].map((entry) => entry.image)).toEqual([
      'https://api.test/uploads/a.jpg',
      'https://cdn.test/b.jpg',
    ]);
  });

  test('returns empty maps when the API omits them or sends an images array', async () => {
    respondWith({ images: [] });
    await expect(fetchFeed()).resolves.toEqual({ users: {}, images: {}, hasMore: false });
  });

  test('asks for the next page without the cards already in the stack', async () => {
    respondWith({ compatibleUsers: {}, images: {}, hasMore: true });

    const page = await fetchFeedPage(['u1', 'u2']);

    expect(mockedFetch).toHaveBeenCalledWith('/feed/', {
      method: 'POST',
      body: JSON.stringify({ exclude: ['u1', 'u2'] }),
    });
    expect(page.hasMore).toBe(true);
  });
});

describe('profiles', () => {
  test('fetchOwnProfile reads hobbies from the user, then the payload', async () => {
    respondWith({ user: { email: 'me@test' }, images: ['/a.jpg'], hobbies: ['film'] });

    const profile = await fetchOwnProfile();

    expect(profile.user?.email).toBe('me@test');
    expect(profile.images).toEqual([{ image: '/a.jpg' }]);
    expect(profile.hobbies).toEqual(['film']);
  });

  test('fetchOwnProfile returns a null user when signed out', async () => {
    respondWith({});
    await expect(fetchOwnProfile()).resolves.toMatchObject({ user: null, images: [] });
  });

  test('fetchProfile asks for the id and throws when the user is missing', async () => {
    respondWith({ user: { email: 'sam@test' }, images: [] });
    await expect(fetchProfile('u2')).resolves.toMatchObject({ user: { email: 'sam@test' } });
    expect(mockedFetch).toHaveBeenCalledWith('/feed/getUser', {
      method: 'POST',
      body: JSON.stringify({ id: 'u2' }),
    });

    respondWith({});
    await expect(fetchProfile('gone')).rejects.toThrow('Profile not found');
  });
});
