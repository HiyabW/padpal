/**
 * @fileoverview Month / day / year select pill shared by the birthday and move-in steps.
 */

import React, { useEffect, useState } from 'react';
import {
  MONTH_OPTIONS,
  clampDay,
  dateFromParts,
  dayOptions,
  daysInMonth,
  partsFromDate,
  type DateParts,
} from './datePillHelpers';
import './steps.css';

export type DatePillProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
  years: number[];
  /** Accessible name for the control group. */
  'aria-label'?: string;
  className?: string;
};

/**
 * Hero MM / DD / YYYY selects. Day is always choosable (unlike some native
 * date pickers that trap you in month/year mode). Shared by birthday and move-in.
 * @param props - Date value, onChange, year options, aria-label and className.
 * @returns The date pill.
 */
function DatePill({
  value,
  onChange,
  years,
  'aria-label': ariaLabel = 'Date',
  className,
}: DatePillProps) {
  const [parts, setParts] = useState<DateParts>(() => partsFromDate(value));
  const days = dayOptions(parts.year, parts.month);

  useEffect(() => {
    if (value) {
      setParts(partsFromDate(value));
    }
  }, [value]);

  /**
   * Applies a month/day/year change, clamping the day to the month.
   * @param patch - Changed parts.
   */
  const update = (patch: Partial<DateParts>) => {
    setParts((prev) => {
      const next: DateParts = { ...prev, ...patch };
      if (next.day != null && next.month != null) {
        const max = daysInMonth(next.year ?? 2000, next.month);
        if (next.day > max) {
          next.day = max;
        }
      }
      if (next.month != null && next.day != null && next.year != null) {
        next.day = clampDay(next.year, next.month, next.day);
      }
      onChange(dateFromParts(next));
      return next;
    });
  };

  return (
    <div
      className={['pp-birthday', className].filter(Boolean).join(' ')}
      role="group"
      aria-label={ariaLabel}
    >
      <label className="pp-birthday__segment">
        <span className="pp-birthday__caption">Month</span>
        <select
          className="pp-birthday__select"
          aria-label="Month"
          value={parts.month ?? ''}
          onChange={(event) => {
            const month = event.target.value ? Number(event.target.value) : null;
            update({ month });
          }}
        >
          <option value="" disabled>
            MM
          </option>
          {MONTH_OPTIONS.map((month) => (
            <option key={month.value} value={month.value}>
              {String(month.value).padStart(2, '0')}
            </option>
          ))}
        </select>
      </label>

      <span className="pp-birthday__slash" aria-hidden>
        /
      </span>

      <label className="pp-birthday__segment">
        <span className="pp-birthday__caption">Day</span>
        <select
          className="pp-birthday__select"
          aria-label="Day"
          value={parts.day ?? ''}
          onChange={(event) => {
            const day = event.target.value ? Number(event.target.value) : null;
            update({ day });
          }}
        >
          <option value="" disabled>
            DD
          </option>
          {days.map((day) => (
            <option key={day} value={day}>
              {String(day).padStart(2, '0')}
            </option>
          ))}
        </select>
      </label>

      <span className="pp-birthday__slash" aria-hidden>
        /
      </span>

      <label className="pp-birthday__segment pp-birthday__segment--year">
        <span className="pp-birthday__caption">Year</span>
        <select
          className="pp-birthday__select"
          aria-label="Year"
          value={parts.year ?? ''}
          onChange={(event) => {
            const year = event.target.value ? Number(event.target.value) : null;
            update({ year });
          }}
        >
          <option value="" disabled>
            YYYY
          </option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export default DatePill;
