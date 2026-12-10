import React, { useId, useRef } from 'react';
import { ageFromBirthday, formatBirthdayDisplay } from '../steps';
import './steps.css';

export type BirthdayStepProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
};

function BirthdayStep({ value, onChange }: BirthdayStepProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const age = value ? ageFromBirthday(value) : null;
  const maxDate = eighteenYearsAgoISO();

  return (
    <div className="pp-onboarding-step">
      <button
        type="button"
        className="pp-onboarding-date"
        onClick={() => {
          const input = inputRef.current;
          if (!input) return;
          try {
            input.showPicker();
          } catch {
            input.click();
          }
        }}
      >
        {value ? formatBirthdayDisplay(value) : 'MM / DD / YYYY'}
      </button>
      <input
        ref={inputRef}
        id={inputId}
        className="pp-onboarding-date__native"
        type="date"
        max={maxDate}
        value={value ? toISODate(value) : ''}
        onChange={(event) => {
          const next = event.target.value ? parseISODate(event.target.value) : null;
          onChange(next);
        }}
        aria-label="Birthday"
      />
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
