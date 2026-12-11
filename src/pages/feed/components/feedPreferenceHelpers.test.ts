import {
  filterVerifiedUsers,
  formatMoveInCardLabel,
  moveDateToPayload,
  readAgePreferences,
  readMoveDateInput,
  readStringList,
  summarizePreference,
} from './feedPreferenceHelpers';

describe('feedPreferenceHelpers', () => {
  it('normalizes string lists', () => {
    expect(readStringList([' Men ', '', 'Women'])).toEqual(['Men', 'Women']);
    expect(readStringList('Los Angeles')).toEqual(['Los Angeles']);
  });

  it('reads age preferences from object or tuple shapes', () => {
    expect(readAgePreferences([{ min: 21, max: 30 }])).toEqual({
      min: 21,
      max: 30,
    });
    expect(readAgePreferences([18, 40])).toEqual({ min: 18, max: 40 });
  });

  it('formats move dates for date inputs and payloads', () => {
    expect(readMoveDateInput('2026-08-01T00:00:00.000Z')).toBe('2026-08-01');
    expect(moveDateToPayload('2026-08-01')).toBe('2026-08-01T00:00:00.000Z');
  });

  it('formats move-in for the user card as abbreviated month + day', () => {
    expect(formatMoveInCardLabel('2027-01-12T00:00:00.000Z')).toBe('Jan 12');
    expect(formatMoveInCardLabel(null)).toBeNull();
  });

  it('keeps only verified people when the feed toggle is on', () => {
    const users = {
      a: { isVerified: true },
      b: { isVerified: false },
      c: {},
      d: { isVerified: true },
    };
    expect(filterVerifiedUsers(users, false)).toBe(users);
    expect(filterVerifiedUsers(users, true)).toEqual({
      a: { isVerified: true },
      d: { isVerified: true },
    });
  });

  it('summarizes preference rows', () => {
    expect(
      summarizePreference('gender', { genderPreferences: ['Women', 'Men'] })
    ).toBe('Women, Men');
    expect(summarizePreference('city', { city: ['Los Angeles'] })).toBe(
      'Los Angeles'
    );
    expect(
      summarizePreference('move', {
        expectedMoveOut: '2027-06-01T00:00:00.000Z',
        moveInFlexibilityMonths: 2,
      })
    ).toMatch(/Jun 1, 2027.*±2 mo/);
    expect(
      summarizePreference('age', { agePreferences: [{ min: 20, max: 28 }] })
    ).toBe('20–28');
  });
});
