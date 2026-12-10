import React from 'react';
import { FormField, TextInput } from '../../../components/ui';
import type { SliderRangeAnswer } from '../../../types/survey';
import './steps.css';

export type RangeStepProps = {
  value: SliderRangeAnswer;
  onChange: (value: SliderRangeAnswer) => void;
  minBound: number;
  maxBound: number;
  minLabel: string;
  maxLabel: string;
  suffix?: string;
};

function RangeStep({
  value,
  onChange,
  minBound,
  maxBound,
  minLabel,
  maxLabel,
  suffix = '',
}: RangeStepProps) {
  return (
    <div className="pp-onboarding-step pp-onboarding-step--range">
      <FormField id="range-min" label={minLabel}>
        <TextInput
          id="range-min"
          type="number"
          inputMode="numeric"
          min={minBound}
          max={maxBound}
          value={String(value.min)}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange({
              min: Number.isFinite(next) ? next : minBound,
              max: value.max,
            });
          }}
        />
      </FormField>
      <FormField id="range-max" label={maxLabel}>
        <TextInput
          id="range-max"
          type="number"
          inputMode="numeric"
          min={minBound}
          max={maxBound}
          value={String(value.max)}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange({
              min: value.min,
              max: Number.isFinite(next) ? next : maxBound,
            });
          }}
        />
      </FormField>
      <p className="pp-onboarding-step__hint">
        {value.min}
        {suffix} – {value.max}
        {suffix}
      </p>
    </div>
  );
}

export default RangeStep;
