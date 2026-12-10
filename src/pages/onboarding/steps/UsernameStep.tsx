import React from 'react';
import { FormField, TextInput } from '../../../components/ui';
import './steps.css';

export type UsernameStepProps = {
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

function UsernameStep({ value, error = '', onChange }: UsernameStepProps) {
  return (
    <div className="pp-onboarding-step">
      <FormField id="username" label="Username" error={error}>
        <TextInput
          id="username"
          value={value}
          placeholder="@username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          error={Boolean(error)}
          onChange={(event) => {
            const raw = event.target.value.replace(/^@/, '').toLowerCase();
            onChange(raw.replace(/[^a-z0-9_]/g, ''));
          }}
        />
      </FormField>
      <p className="pp-onboarding-step__hint">3–20 characters · letters, numbers, _</p>
    </div>
  );
}

export default UsernameStep;
