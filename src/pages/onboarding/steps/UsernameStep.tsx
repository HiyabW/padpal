import React, { useEffect, useId, useState } from 'react';
import { checkUsernameAvailable } from '../../../api/username';
import { FormField, TextInput } from '../../../components/ui';
import { isValidUsername } from '../steps';
import {
  USERNAME_AVAILABILITY_DEBOUNCE_MS,
  availabilityFromCheck,
  normalizeUsernameInput,
  type UsernameAvailabilityStatus,
} from './usernameAvailability';
import './steps.css';

export type UsernameStepProps = {
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

function statusMessage(status: UsernameAvailabilityStatus): string {
  switch (status) {
    case 'checking':
      return 'Checking…';
    case 'available':
      return 'Username is free';
    case 'taken':
      return 'Username is taken';
    case 'invalid':
      return '3–20 characters · letters, numbers, _';
    case 'error':
      return 'Could not verify username';
    default:
      return '';
  }
}

function UsernameStep({ value, error = '', onChange }: UsernameStepProps) {
  const statusId = useId();
  const [status, setStatus] = useState<UsernameAvailabilityStatus>('idle');

  useEffect(() => {
    if (!value) {
      setStatus('idle');
      return undefined;
    }

    if (!isValidUsername(value)) {
      setStatus('invalid');
      return undefined;
    }

    setStatus('checking');
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const available = await checkUsernameAvailable(value);
        if (!cancelled) {
          setStatus(availabilityFromCheck(available));
        }
      } catch {
        if (!cancelled) {
          setStatus('error');
        }
      }
    }, USERNAME_AVAILABILITY_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value]);

  const liveMessage = statusMessage(status);
  const showLive = !error && Boolean(liveMessage);
  const describedBy = [error ? undefined : showLive ? statusId : undefined]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="pp-onboarding-step">
      <FormField id="username" label="Username" error={error}>
        <TextInput
          id="username"
          value={value}
          placeholder="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          error={Boolean(error) || status === 'taken' || status === 'error'}
          aria-describedby={describedBy}
          startAdornment={<span aria-hidden="true">@</span>}
          onChange={(event) => {
            onChange(normalizeUsernameInput(event.target.value));
          }}
        />
      </FormField>
      {error ? null : showLive ? (
        <p
          id={statusId}
          className={`pp-username-availability pp-username-availability--${status}`}
          role="status"
          aria-live="polite"
        >
          {liveMessage}
        </p>
      ) : (
        <p className="pp-onboarding-step__hint">3–20 characters · letters, numbers, _</p>
      )}
    </div>
  );
}

export default UsernameStep;
