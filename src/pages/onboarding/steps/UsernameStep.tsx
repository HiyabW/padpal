/**
 * @fileoverview Username step with a debounced availability check.
 */

import React, { useCallback } from 'react';
import { checkUsernameAvailable } from '../../../api/username';
import DebouncedHandleField from '../../../components/DebouncedHandleField';
import { isValidUsername } from '../steps';
import { normalizeUsernameInput } from './usernameAvailability';
import './steps.css';

export type UsernameStepProps = {
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

/**
 * Username field.
 * @param props - value, error and onChange.
 * @returns The step body.
 */
function UsernameStep({ value, error = '', onChange }: UsernameStepProps) {
  const checkAvailable = useCallback(
    (next: string) => checkUsernameAvailable(next),
    []
  );

  return (
    <div className="pp-onboarding-step">
      <DebouncedHandleField
        id="username"
        label="Username"
        value={value}
        error={error}
        hint="3–20 characters · letters, numbers, _"
        placeholder="username"
        normalize={normalizeUsernameInput}
        isValid={isValidUsername}
        checkAvailable={checkAvailable}
        availableLabel="Username is free"
        takenLabel="Username is taken"
        invalidLabel="3–20 characters · letters, numbers, _"
        onChange={onChange}
      />
    </div>
  );
}

export default UsernameStep;
