/**
 * @fileoverview Phone number step.
 */

import React from 'react';
import { FormField, TextInput } from '../../../components/ui';
import './steps.css';

export type PhoneStepProps = {
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

/**
 * Phone input.
 * @param props - value, error and onChange.
 * @returns The step body.
 */
function PhoneStep({ value, error = '', onChange }: PhoneStepProps) {
  return (
    <div className="pp-onboarding-step">
      <FormField id="phone" label="Phone number" error={error}>
        <TextInput
          id="phone"
          type="tel"
          inputMode="numeric"
          value={value}
          placeholder="6619772543"
          autoComplete="tel"
          error={Boolean(error)}
          onChange={(event) => {
            onChange(event.target.value.replace(/\D/g, '').slice(0, 10));
          }}
        />
      </FormField>
    </div>
  );
}

export default PhoneStep;
