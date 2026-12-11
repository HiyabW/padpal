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

export type BirthdayParts = {
  month: number | null;
  day: number | null;
  year: number | null;
};

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function clampDay(year: number, month: number, day: number): number {
  const max = daysInMonth(year, month);
  return Math.min(Math.max(1, day), max);
}

export function partsFromDate(date: Date | null): BirthdayParts {
  if (!date) {
    return { month: null, day: null, year: null };
  }
  return {
    month: date.getMonth() + 1,
    day: date.getDate(),
    year: date.getFullYear(),
  };
}

export function dateFromParts(parts: BirthdayParts): Date | null {
  const { month, day, year } = parts;
  if (month == null || day == null || year == null) return null;
  const clamped = clampDay(year, month, day);
  return new Date(year, month - 1, clamped);
}

/** Inclusive year range for birthday selects (18+ through ~100). */
export function yearOptions(now = new Date()): number[] {
  const maxYear = now.getFullYear() - 18;
  const minYear = now.getFullYear() - 100;
  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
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
