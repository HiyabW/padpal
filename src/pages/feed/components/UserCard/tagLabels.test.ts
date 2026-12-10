import {
  ageFromBirthday,
  hobbyChipLabel,
  lifestyleTagsFromUser,
  normalizeHobbyList,
  sharedHobbyTags,
} from './tagLabels';

describe('home feed tag helpers (KAN-9)', () => {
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

  test('intersects hobbies case-insensitively', () => {
    expect(
      sharedHobbyTags(['Fashion', 'Makeup', 'Cooking'], ['fashion', 'Hiking'])
    ).toEqual(['Fashion']);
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

  test('parses birthday strings into age', () => {
    expect(ageFromBirthday('2000-04-09')).toBeGreaterThanOrEqual(18);
    expect(ageFromBirthday('25')).toBe(25);
  });
});
