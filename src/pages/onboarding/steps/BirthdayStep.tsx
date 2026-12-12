/**
 * @fileoverview Birthday step: date pill limited to people 18 and over.
 */

import React, { useMemo } from 'react';
import { ageFromBirthday } from '../steps';
import { birthdayYearOptions } from './datePillHelpers';
import DatePill from './DatePill';
import './steps.css';

export type BirthdayStepProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
};

/**
 * Hero MM / DD / YYYY selects. Day is always choosable (unlike some native
 * date pickers that trap you in month/year mode).
 * @param props - value and onChange.
 * @returns The step body.
 */
function BirthdayStep({ value, onChange }: BirthdayStepProps) {
  const age = value ? ageFromBirthday(value) : null;
  const years = useMemo(() => birthdayYearOptions(), []);

  return (
    <div className="pp-onboarding-step pp-onboarding-step--birthday">
      <DatePill
        value={value}
        onChange={onChange}
        years={years}
        aria-label="Birthday"
      />

      {age != null && age >= 18 ? (
        <p className="pp-birthday__age">You&apos;re {age}! 🎂</p>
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
