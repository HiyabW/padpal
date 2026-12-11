import {
  birthdayYearOptions,
  isFutureMoveInDate,
  localDateToUtcPayload,
  moveInYearOptions,
  normalizeFlexibilityMonths,
  utcPayloadToLocalDate,
} from './datePillHelpers';

describe('datePillHelpers (KAN-125)', () => {
  test('birthdayYearOptions are 18+ through 100 years', () => {
    const now = new Date(2026, 11, 10);
    const years = birthdayYearOptions(now);
    expect(years[0]).toBe(2008);
    expect(years[years.length - 1]).toBe(1926);
  });

  test('moveInYearOptions are this year through +5', () => {
    const now = new Date(2026, 11, 10);
    expect(moveInYearOptions(now)).toEqual([
      2026, 2027, 2028, 2029, 2030, 2031,
    ]);
  });

  test('localDateToUtcPayload uses calendar day as UTC midnight', () => {
    expect(localDateToUtcPayload(new Date(2027, 5, 1))).toBe(
      '2027-06-01T00:00:00.000Z'
    );
  });

  test('utcPayloadToLocalDate round-trips calendar day', () => {
    const local = utcPayloadToLocalDate('2027-06-01T00:00:00.000Z');
    expect(local?.getFullYear()).toBe(2027);
    expect(local?.getMonth()).toBe(5);
    expect(local?.getDate()).toBe(1);
  });

  test('isFutureMoveInDate rejects today and earlier', () => {
    const now = new Date(2026, 11, 10);
    expect(isFutureMoveInDate(new Date(2026, 11, 10), now)).toBe(false);
    expect(isFutureMoveInDate(new Date(2026, 11, 11), now)).toBe(true);
  });

  test('normalizeFlexibilityMonths clamps 0–12', () => {
    expect(normalizeFlexibilityMonths(undefined)).toBe(0);
    expect(normalizeFlexibilityMonths(3.6)).toBe(4);
    expect(normalizeFlexibilityMonths(99)).toBe(12);
  });
});
