import React from 'react';
import { SelectionPill } from '../../../components/ui';
import { GENDER_PREF_OPTIONS } from '../steps';
import './steps.css';

export type GenderPrefsStepProps = {
  value: string[];
  onChange: (value: string[]) => void;
};

function GenderPrefsStep({ value, onChange }: GenderPrefsStepProps) {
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
