import React, { useEffect, useMemo, useState } from 'react';
import { ageFromBirthday } from '../steps';
import {
  MONTH_OPTIONS,
  clampDay,
  dateFromParts,
  dayOptions,
  daysInMonth,
  partsFromDate,
  yearOptions,
  type BirthdayParts,
} from './birthdayHelpers';
import './steps.css';

export type BirthdayStepProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
};

/**
 * Hero MM / DD / YYYY selects — day is always choosable (unlike some native
 * date pickers that trap you in month/year mode).
 */
function BirthdayStep({ value, onChange }: BirthdayStepProps) {
  const [parts, setParts] = useState<BirthdayParts>(() => partsFromDate(value));
  const age = value ? ageFromBirthday(value) : null;
  const years = useMemo(() => yearOptions(), []);
  const days = dayOptions(parts.year, parts.month);

  useEffect(() => {
    if (value) {
      setParts(partsFromDate(value));
    }
  }, [value]);

  const update = (patch: Partial<BirthdayParts>) => {
    setParts((prev) => {
      const next: BirthdayParts = { ...prev, ...patch };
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
    <div className="pp-onboarding-step pp-onboarding-step--birthday">
      <div className="pp-birthday" role="group" aria-label="Birthday">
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

      {age != null && age >= 18 ? (
        <p className="pp-birthday__age">You&apos;re {age}</p>
      ) : null}
      {age != null && age < 18 ? (
        <p className="pp-onboarding-step__error pp-birthday__error" role="alert">
          PadPal users must be 18 or older.
        </p>
      ) : null}
    </div>
  );
}

export default BirthdayStep;
