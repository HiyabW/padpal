import {
  chromeUsername,
  userMatchesProfileId,
  visibleProfileUser,
} from './profileVisibility';

describe('profileVisibility', () => {
  test('rejects a stale own card when the URL targets someone else', () => {
    const own = { email: 'me@padpal.local', _id: 'own-1', username: 'me' };
    expect(userMatchesProfileId(own, 'peer-9')).toBe(false);
    expect(visibleProfileUser(own, 'peer-9')).toBeNull();
  });

  test('accepts the card once ids match (_id or id)', () => {
    const peer = {
      email: 'peer@padpal.local',
      _id: 'peer-9',
      username: 'jordan',
    };
    expect(userMatchesProfileId(peer, 'peer-9')).toBe(true);
    expect(visibleProfileUser(peer, 'peer-9')).toEqual(peer);
    expect(
      userMatchesProfileId(
        { email: 'x@y.z', id: 'peer-9', username: 'jordan' },
        'peer-9'
      )
    ).toBe(true);
  });

  test('peer chrome never falls back to the viewer auth username', () => {
    expect(
      chromeUsername({
        profileUser: null,
        authUser: { email: 'me@padpal.local', username: 'me' },
        isOwnProfile: false,
      })
    ).toBe('');
  });

  test('own chrome may fall back to auth username while loading', () => {
    expect(
      chromeUsername({
        profileUser: null,
        authUser: { email: 'me@padpal.local', username: 'me' },
        isOwnProfile: true,
      })
    ).toBe('@me');
  });
});
