import {
  clampDay,
  dateFromParts,
  dayOptions,
  daysInMonth,
  isAtLeastEighteen,
  partsFromDate,
  birthdayYearOptions,
} from './datePillHelpers';

describe('birthday date helpers', () => {
  test('daysInMonth handles leap years', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
    expect(daysInMonth(2024, 4)).toBe(30);
  });

  test('clampDay keeps day inside the month', () => {
    expect(clampDay(2023, 2, 31)).toBe(28);
    expect(clampDay(2024, 2, 31)).toBe(29);
    expect(clampDay(2024, 1, 0)).toBe(1);
  });

  test('dateFromParts returns null until all parts are set', () => {
    expect(dateFromParts({ month: 4, day: null, year: 2000 })).toBeNull();
    const date = dateFromParts({ month: 4, day: 9, year: 2000 });
    expect(date?.getFullYear()).toBe(2000);
    expect(date?.getMonth()).toBe(3);
    expect(date?.getDate()).toBe(9);
  });

  test('partsFromDate round-trips', () => {
    expect(partsFromDate(new Date(2000, 3, 9))).toEqual({
      month: 4,
      day: 9,
      year: 2000,
    });
  });

  test('dayOptions length matches month length', () => {
    expect(dayOptions(2024, 2)).toHaveLength(29);
    expect(dayOptions(2023, 2)).toHaveLength(28);
  });

  test('birthdayYearOptions are 18+ through 100 years', () => {
    const now = new Date(2026, 11, 10);
    const years = birthdayYearOptions(now);
    expect(years[0]).toBe(2008);
    expect(years[years.length - 1]).toBe(1926);
  });

  test('isAtLeastEighteen uses calendar cutoff', () => {
    const now = new Date(2026, 11, 10);
    expect(isAtLeastEighteen(new Date(2008, 11, 10), now)).toBe(true);
    expect(isAtLeastEighteen(new Date(2008, 11, 11), now)).toBe(false);
  });
});
