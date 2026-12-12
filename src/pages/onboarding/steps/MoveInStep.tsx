/**
 * @fileoverview Move-in date step with flexibility in months.
 */

import React, { useMemo } from 'react';
import {
  FLEXIBILITY_OPTIONS,
  isFutureMoveInDate,
  moveInYearOptions,
} from './datePillHelpers';
import DatePill from './DatePill';
import './steps.css';

export type MoveInStepProps = {
  value: Date | null;
  flexibilityMonths: number;
  onChange: (value: Date | null) => void;
  onFlexibilityChange: (months: number) => void;
  /** Compact layout for feed settings sheet. */
  compact?: boolean;
};

/**
 * Preferred move-in date (birthday-style pill) plus ± months flexibility (KAN-125).
 * @param props - Date, flexibility and their change handlers.
 * @returns The step body.
 */
function MoveInStep({
  value,
  flexibilityMonths,
  onChange,
  onFlexibilityChange,
  compact = false,
}: MoveInStepProps) {
  const years = useMemo(() => moveInYearOptions(), []);
  const showPastError = Boolean(value && !isFutureMoveInDate(value));

  return (
    <div
      className={[
        'pp-onboarding-step',
        'pp-onboarding-step--birthday',
        'pp-move-in',
        compact ? 'pp-move-in--compact' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <DatePill
        value={value}
        onChange={onChange}
        years={years}
        aria-label="Move-in date"
      />

      {showPastError ? (
        <p className="pp-onboarding-step__error pp-birthday__error" role="alert">
          Move-in date must be in the future.
        </p>
      ) : null}

      <label className="pp-move-in__flex">
        <span className="pp-move-in__flexLabel">Flexibility</span>
        <select
          className="pp-move-in__flexSelect"
          aria-label="Move-in flexibility"
          value={flexibilityMonths}
          onChange={(event) => {
            onFlexibilityChange(Number(event.target.value));
          }}
        >
          {FLEXIBILITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="pp-move-in__flexHint">
          How many months earlier or later still works for you.
        </span>
      </label>
    </div>
  );
}

export default MoveInStep;
