/**
 * @fileoverview Calendar helpers for the date pills: day counts, year options, the 18+ check
 * and UTC-midnight payload conversion for move-in dates.
 */

/** Minimum age to sign up. */
const MIN_AGE = 18;
/** Oldest birthday year offered, counted back from this year. */
const MAX_BIRTHDAY_YEARS_BACK = 100;
const MAX_FLEXIBILITY_MONTHS = 12;

export const MONTH_OPTIONS = [
  { value: 1, label: 'Jan' },
  { value: 2, label: 'Feb' },
  { value: 3, label: 'Mar' },
  { value: 4, label: 'Apr' },
  { value: 5, label: 'May' },
  { value: 6, label: 'Jun' },
  { value: 7, label: 'Jul' },
  { value: 8, label: 'Aug' },
  { value: 9, label: 'Sep' },
  { value: 10, label: 'Oct' },
  { value: 11, label: 'Nov' },
  { value: 12, label: 'Dec' },
] as const;

export type DateParts = {
  month: number | null;
  day: number | null;
  year: number | null;
};

/**
 * Number of days in a month.
 * @param year - Year.
 * @param month - Month (1-12).
 * @returns The day count.
 */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Clamps a day into the month.
 * @param year - Year.
 * @param month - Month (1-12).
 * @param day - Day.
 * @returns A valid day.
 */
export function clampDay(year: number, month: number, day: number): number {
  const max = daysInMonth(year, month);
  return Math.min(Math.max(1, day), max);
}

/**
 * Splits a date into month/day/year parts.
 * @param date - Date, or null.
 * @returns The parts (all null for no date).
 */
export function partsFromDate(date: Date | null): DateParts {
  if (!date) {
    return { month: null, day: null, year: null };
  }
  return {
    month: date.getMonth() + 1,
    day: date.getDate(),
    year: date.getFullYear(),
  };
}

/**
 * Builds a local date once all parts are set.
 * @param parts - Month/day/year.
 * @returns The date, or null when a part is missing.
 */
export function dateFromParts(parts: DateParts): Date | null {
  const { month, day, year } = parts;
  if (month == null || day == null || year == null) return null;
  const clamped = clampDay(year, month, day);
  return new Date(year, month - 1, clamped);
}

/**
 * Inclusive year range for birthday selects (18+ through ~100), newest first.
 * @param now - Current date.
 * @returns The years.
 */
export function birthdayYearOptions(now = new Date()): number[] {
  const maxYear = now.getFullYear() - MIN_AGE;
  const minYear = now.getFullYear() - MAX_BIRTHDAY_YEARS_BACK;
  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
    years.push(y);
  }
  return years;
}

/**
 * Future years for move-in (this year through +ahead).
 * @param now - Current date.
 * @param ahead - How many years ahead to offer.
 * @returns The years.
 */
export function moveInYearOptions(now = new Date(), ahead = 5): number[] {
  const start = now.getFullYear();
  const years: number[] = [];
  for (let y = start; y <= start + ahead; y += 1) {
    years.push(y);
  }
  return years;
}

/**
 * Day numbers for the chosen month.
 * @param year - Year, if chosen.
 * @param month - Month, if chosen.
 * @returns 1 to the month's length.
 */
export function dayOptions(year: number | null, month: number | null): number[] {
  const y = year ?? 2000;
  const m = month ?? 1;
  const count = daysInMonth(y, m);
  return Array.from({ length: count }, (_, i) => i + 1);
}

/**
 * True when the date is on or before the 18th birthday cutoff.
 * @param date - Birthday.
 * @param now - Current date.
 * @returns Whether the person is 18 or older.
 */
export function isAtLeastEighteen(date: Date, now = new Date()): boolean {
  const cutoff = new Date(now.getFullYear() - MIN_AGE, now.getMonth(), now.getDate());
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return normalized.getTime() <= cutoff.getTime();
}

/**
 * Local calendar date to the UTC midnight payload used by the feed filter.
 * @param date - Local date.
 * @returns ISO string at UTC midnight.
 */
export function localDateToUtcPayload(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T00:00:00.000Z`;
}

/**
 * Stored move-in ISO / Date to a local Date for the pill (calendar-day stable).
 * @param value - Stored value.
 * @returns The local date, or null when invalid.
 */
export function utcPayloadToLocalDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return new Date(
      value.getUTCFullYear(),
      value.getUTCMonth(),
      value.getUTCDate()
    );
  }
  const raw = String(value);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(raw);
  if (!Number.isFinite(parsed.getTime())) return null;
  return new Date(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );
}

/**
 * Clamps move-in flexibility to whole months between 0 and 12.
 * @param raw - Stored value.
 * @returns The months.
 */
export function normalizeFlexibilityMonths(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_FLEXIBILITY_MONTHS, Math.max(0, Math.round(n)));
}

/**
 * Whether a move-in date is after today.
 * @param date - Move-in date.
 * @param now - Current date.
 * @returns True for a future date.
 */
export function isFutureMoveInDate(date: Date, now = new Date()): boolean {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return normalized.getTime() > today.getTime();
}

export const FLEXIBILITY_OPTIONS = Array.from({ length: MAX_FLEXIBILITY_MONTHS + 1 }, (_, months) => ({
  value: months,
  label:
    months === 0
      ? 'Exact date only'
      : months === 1
        ? '± 1 month'
        : `± ${months} months`,
}));
