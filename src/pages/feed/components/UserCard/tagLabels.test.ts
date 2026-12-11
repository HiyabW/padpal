import {
  ageFromBirthday,
  createdAtFromObjectId,
  hobbyChipLabel,
  isAccountNewHere,
  showVerifiedBadge,
  lifestyleTagsFromUser,
  normalizeHobbyList,
  normalizePrompts,
  sharedHobbyTags,
  splitLeadingIcon,
  zodiacFromBirthday,
} from './tagLabels';

describe('home feed tag helpers (KAN-9 / KAN-64)', () => {
  test('maps lifestyle prefs to emoji pills', () => {
    const tags = lifestyleTagsFromUser({
      gender: 'Woman',
      cleanlinessPreferences: 'Very Important',
      smokerPreferences: "Don't care",
      guestPreferences: 'Very Often',
      petPreferences: 'No',
    });
    expect(tags.map((t) => t.label)).toEqual([
      '♀ Woman',
      '🧼 Very Clean',
      '🚬 Sometimes',
      '👯‍♀️ Frequent Guests',
      '🚫 No Pets',
    ]);
  });

  test('puts zodiac first in the About Me badge list', () => {
    const tags = lifestyleTagsFromUser({
      age: '2001-09-04',
      gender: 'Woman',
      cleanlinessPreferences: 'Very Important',
    });
    expect(tags.map((t) => t.label)).toEqual([
      '♍️ Virgo',
      '♀ Woman',
      '🧼 Very Clean',
    ]);
  });

  test('intersects hobbies case-insensitively', () => {
    expect(
      sharedHobbyTags(['Fashion', 'Makeup', 'Cooking'], ['fashion', 'Hiking'])
    ).toEqual(['Fashion']);
  });

  test('intersects emoji-prefixed hobbies with plain labels', () => {
    expect(
      sharedHobbyTags(
        ['👗 Fashion', '💄 Makeup', 'Movies'],
        ['fashion', '💄 Makeup', 'Hiking']
      )
    ).toEqual(['👗 Fashion', '💄 Makeup']);
  });

  test('normalizes object hobby payloads from the API', () => {
    expect(
      normalizeHobbyList([{ label: 'Fashion' }, { name: 'Makeup' }, 'cooking', 3])
    ).toEqual(['Fashion', 'Makeup', 'cooking']);
  });

  test('formats shared hobby chips with emoji', () => {
    expect(hobbyChipLabel('Fashion')).toBe('👗 fashion');
    expect(hobbyChipLabel('photography')).toBe('📷 photography');
  });

  test('splits leading icon glyphs from badge labels', () => {
    expect(splitLeadingIcon('🧼 Very Clean')).toEqual({
      icon: '🧼',
      text: 'Very Clean',
    });
    expect(splitLeadingIcon('♀ Woman')).toEqual({
      icon: '♀',
      text: 'Woman',
    });
    expect(splitLeadingIcon('👯‍♀️ Frequent Guests')).toEqual({
      icon: '👯‍♀️',
      text: 'Frequent Guests',
    });
    expect(splitLeadingIcon('No icon here')).toEqual({
      text: 'No icon here',
    });
  });

  test('parses birthday strings into age', () => {
    expect(ageFromBirthday('2000-04-09')).toBeGreaterThanOrEqual(18);
    expect(ageFromBirthday('25')).toBe(25);
  });

  test('maps birthdays to zodiac badges', () => {
    expect(zodiacFromBirthday('2000-09-04')).toEqual({
      key: 'virgo',
      label: '♍️ Virgo',
    });
    expect(zodiacFromBirthday('1999-03-21')?.label).toBe('♈️ Aries');
    expect(zodiacFromBirthday('1999-12-25')?.label).toBe('♑️ Capricorn');
    expect(zodiacFromBirthday('1999-01-10')?.label).toBe('♑️ Capricorn');
    expect(zodiacFromBirthday('1999-01-20')?.label).toBe('♒️ Aquarius');
    expect(zodiacFromBirthday('24')).toBeNull();
    expect(zodiacFromBirthday(undefined)).toBeNull();
  });

  test('marks accounts under 30 days as new here', () => {
    const recent = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const old = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    expect(isAccountNewHere({ createdAt: recent })).toBe(true);
    expect(isAccountNewHere({ createdAt: old })).toBe(false);
    expect(isAccountNewHere({ newHere: true, createdAt: old })).toBe(true);
  });

  test('derives createdAt from Mongo ObjectId when missing', () => {
    const nowOid =
      Math.floor(Date.now() / 1000).toString(16).padStart(8, '0') +
      'aaaaaaaaaaaaaaaa';
    expect(createdAtFromObjectId(nowOid)).not.toBeNull();
    expect(isAccountNewHere({ _id: nowOid })).toBe(true);
  });

  test('shows the verified badge only when isVerified is true', () => {
    expect(showVerifiedBadge({ isVerified: true })).toBe(true);
    expect(showVerifiedBadge({ isVerified: false })).toBe(false);
    expect(showVerifiedBadge({})).toBe(false);
    expect(showVerifiedBadge({ isVerified: 'true' as unknown as boolean })).toBe(false);
  });

  test('normalizes prompt payloads', () => {
    expect(
      normalizePrompts([
        { prompt: 'My biggest hear me out...', answer: 'peppa pig', emoji: '🌶️' },
        { question: 'skip me' },
        null,
      ])
    ).toEqual([
      {
        prompt: 'My biggest hear me out...',
        answer: 'peppa pig',
        emoji: '🌶️',
      },
    ]);
  });
});
