import React, { useId } from 'react';
import { ageFromBirthday, formatBirthdayDisplay } from '../steps';
import './steps.css';

export type BirthdayStepProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
};

/**
 * Birthday control for slim onboarding.
 *
 * iOS Safari ignores programmatic `showPicker()` / `.click()` on a 1×1,
 * `pointer-events: none` date input. The native input must receive the real
 * tap, so it is stretched over the styled pill (opacity 0) instead.
 */
function BirthdayStep({ value, onChange }: BirthdayStepProps) {
  const inputId = useId();
  const age = value ? ageFromBirthday(value) : null;
  const maxDate = eighteenYearsAgoISO();

  return (
    <div className="pp-onboarding-step">
      <label className="pp-onboarding-date" htmlFor={inputId}>
        <span className="pp-onboarding-date__text">
          {value ? formatBirthdayDisplay(value) : 'MM / DD / YYYY'}
        </span>
        <input
          id={inputId}
          className="pp-onboarding-date__native"
          type="date"
          max={maxDate}
          value={value ? toISODate(value) : ''}
          onClick={(event) => {
            // Desktop Chrome only opens the calendar from the icon; showPicker
            // from this same user tap opens it for the whole pill. iOS may
            // throw — the native tap still opens the wheel picker.
            const input = event.currentTarget;
            try {
              if (typeof input.showPicker === 'function') {
                input.showPicker();
              }
            } catch {
              /* ignore */
            }
          }}
          onChange={(event) => {
            const next = event.target.value ? parseISODate(event.target.value) : null;
            onChange(next);
          }}
          aria-label="Birthday"
        />
      </label>
      {age != null && age >= 18 ? (
        <p className="pp-onboarding-step__hint">You&apos;re {age} years old! 🎂</p>
      ) : null}
      {age != null && age < 18 ? (
        <p className="pp-onboarding-step__error" role="alert">
          PadPal users must be 18 or older.
        </p>
      ) : null}
    </div>
  );
}

function eighteenYearsAgoISO(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return toISODate(d);
}

function toISODate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export default BirthdayStep;
