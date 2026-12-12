/**
 * @fileoverview "Who do you want to live with" multi-select step.
 */

import React from 'react';
import { SelectionPill } from '../../../components/ui';
import { GENDER_PREF_OPTIONS } from '../steps';
import './steps.css';

export type GenderPrefsStepProps = {
  value: string[];
  onChange: (value: string[]) => void;
};

/**
 * Gender preference pills.
 * @param props - value and onChange.
 * @returns The step body.
 */
function GenderPrefsStep({ value, onChange }: GenderPrefsStepProps) {
  /**
   * Adds or removes an option.
   * @param option - Tapped option.
   */
  const toggle = (option: string) => {
    if (value.includes(option)) {
      onChange(value.filter((item) => item !== option));
    } else {
      onChange([...value, option]);
    }
  };

  return (
    <div className="pp-onboarding-step pp-onboarding-step--stack">
      {GENDER_PREF_OPTIONS.map((option) => (
        <SelectionPill
          key={option}
          selected={value.includes(option)}
          onClick={() => toggle(option)}
        >
          {option}
        </SelectionPill>
      ))}
    </div>
  );
}

export default GenderPrefsStep;
