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

/** @deprecated Prefer DateParts — kept for birthday helper re-exports. */
export type BirthdayParts = DateParts;

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function clampDay(year: number, month: number, day: number): number {
  const max = daysInMonth(year, month);
  return Math.min(Math.max(1, day), max);
}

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

export function dateFromParts(parts: DateParts): Date | null {
  const { month, day, year } = parts;
  if (month == null || day == null || year == null) return null;
  const clamped = clampDay(year, month, day);
  return new Date(year, month - 1, clamped);
}

/** Inclusive year range for birthday selects (18+ through ~100). */
export function birthdayYearOptions(now = new Date()): number[] {
  const maxYear = now.getFullYear() - 18;
  const minYear = now.getFullYear() - 100;
  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
    years.push(y);
  }
  return years;
}

/** @deprecated Use birthdayYearOptions */
export const yearOptions = birthdayYearOptions;

/** Future years for move-in (this year through +N). */
export function moveInYearOptions(now = new Date(), ahead = 5): number[] {
  const start = now.getFullYear();
  const years: number[] = [];
  for (let y = start; y <= start + ahead; y += 1) {
    years.push(y);
  }
  return years;
}

export function dayOptions(year: number | null, month: number | null): number[] {
  const y = year ?? 2000;
  const m = month ?? 1;
  const count = daysInMonth(y, m);
  return Array.from({ length: count }, (_, i) => i + 1);
}

/** True when the composed date is on or before the 18th birthday cutoff. */
export function isAtLeastEighteen(date: Date, now = new Date()): boolean {
  const cutoff = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return normalized.getTime() <= cutoff.getTime();
}

/** Local calendar date → UTC midnight payload used by the feed filter. */
export function localDateToUtcPayload(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T00:00:00.000Z`;
}

/** Stored move-in ISO / Date → local Date for the pill (calendar-day stable). */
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

export function normalizeFlexibilityMonths(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.min(12, Math.max(0, Math.round(n)));
}

export function isFutureMoveInDate(date: Date, now = new Date()): boolean {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return normalized.getTime() > today.getTime();
}

export const FLEXIBILITY_OPTIONS = Array.from({ length: 13 }, (_, months) => ({
  value: months,
  label:
    months === 0
      ? 'Exact date only'
      : months === 1
        ? '± 1 month'
        : `± ${months} months`,
}));
