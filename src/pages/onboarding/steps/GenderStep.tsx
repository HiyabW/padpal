/**
 * @fileoverview Gender single-select step.
 */

import React from 'react';
import { SelectionPill } from '../../../components/ui';
import { GENDER_OPTIONS } from '../steps';
import './steps.css';

export type GenderStepProps = {
  value: string;
  onChange: (value: string) => void;
};

/**
 * Gender pills.
 * @param props - value and onChange.
 * @returns The step body.
 */
function GenderStep({ value, onChange }: GenderStepProps) {
  return (
    <div className="pp-onboarding-step pp-onboarding-step--stack">
      {GENDER_OPTIONS.map((option) => (
        <SelectionPill
          key={option}
          selected={value === option}
          onClick={() => onChange(option)}
        >
          {option}
        </SelectionPill>
      ))}
    </div>
  );
}

export default GenderStep;
