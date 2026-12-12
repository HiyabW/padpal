/**
 * @fileoverview Handle input that normalises what the user types and checks, after a debounce,
 * whether the handle is free or exists, announcing the result to screen readers.
 */

import React, { useEffect, useId, useState } from 'react';
import { FormField, TextInput } from './ui';
import {
  USERNAME_AVAILABILITY_DEBOUNCE_MS,
  availabilityFromCheck,
  type HandleAvailabilityResult,
  type UsernameAvailabilityStatus,
} from '../pages/onboarding/steps/usernameAvailability';
import './DebouncedHandleField.css';

const ERROR_STATUSES = new Set<UsernameAvailabilityStatus>(['taken', 'missing', 'error']);

export type DebouncedHandleFieldProps = {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
  normalize: (raw: string) => string;
  isValid: (value: string) => boolean;
  checkAvailable: (value: string) => Promise<HandleAvailabilityResult>;
  availableLabel?: string;
  takenLabel?: string;
  missingLabel?: string;
  invalidLabel?: string;
  onChange: (value: string) => void;
  onStatusChange?: (status: UsernameAvailabilityStatus) => void;
};

/**
 * Text shown under the field for an availability status.
 * @param status - Current availability status.
 * @param labels - Caller-supplied copy for the available, taken, missing and invalid states.
 * @returns The message, or an empty string when there is nothing to say.
 */
function defaultStatusMessage(
  status: UsernameAvailabilityStatus,
  labels: {
    availableLabel: string;
    takenLabel: string;
    missingLabel: string;
    invalidLabel: string;
  }
): string {
  switch (status) {
    case 'checking':
      return 'Checking…';
    case 'available':
      return labels.availableLabel;
    case 'taken':
      return labels.takenLabel;
    case 'missing':
      return labels.missingLabel;
    case 'invalid':
      return labels.invalidLabel;
    case 'error':
      return 'Could not verify handle';
    default:
      return '';
  }
}

/**
 * Handle field with a debounced availability check.
 * @param props - Field props: value and onChange, normalize/isValid/checkAvailable, optional status copy and onStatusChange.
 * @returns The field with its live status line.
 */
export function DebouncedHandleField({
  id,
  label,
  value,
  error = '',
  hint,
  placeholder = 'handle',
  disabled = false,
  normalize,
  isValid,
  checkAvailable,
  availableLabel = 'Handle is free',
  takenLabel = 'Handle is already linked',
  missingLabel = 'Could not find that account',
  invalidLabel = 'Enter a valid handle',
  onChange,
  onStatusChange,
}: DebouncedHandleFieldProps) {
  const statusId = useId();
  const [status, setStatus] = useState<UsernameAvailabilityStatus>('idle');

  useEffect(() => {
    onStatusChange?.(status);
    // Parent often passes an inline callback; only re-notify when status changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- avoid render loops from unstable onStatusChange
  }, [status]);

  useEffect(() => {
    if (!value) {
      setStatus('idle');
      return undefined;
    }

    if (!isValid(value)) {
      setStatus('invalid');
      return undefined;
    }

    setStatus('checking');
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await checkAvailable(value);
        if (!cancelled) {
          setStatus(availabilityFromCheck(result));
        }
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : '';
        if (/could not find|not found|no such/i.test(message)) {
          setStatus('missing');
          return;
        }
        setStatus('error');
      }
    }, USERNAME_AVAILABILITY_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // Match UsernameStep: debounce only on the typed value.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isValid/checkAvailable are stable enough per field
  }, [value]);

  const liveMessage = defaultStatusMessage(status, {
    availableLabel,
    takenLabel,
    missingLabel,
    invalidLabel,
  });
  const showLive = !error && Boolean(liveMessage);
  const describedBy = showLive ? statusId : undefined;

  return (
    <div className="pp-debounced-handle">
      <FormField id={id} label={label} error={error}>
        <TextInput
          id={id}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          error={Boolean(error) || ERROR_STATUSES.has(status)}
          aria-describedby={describedBy}
          startAdornment={<span aria-hidden="true">@</span>}
          onChange={(event) => {
            onChange(normalize(event.target.value));
          }}
        />
      </FormField>
      {error ? null : showLive ? (
        <p
          id={statusId}
          className={`pp-handle-availability pp-handle-availability--${status}`}
          role="status"
          aria-live="polite"
        >
          {liveMessage}
        </p>
      ) : hint ? (
        <p className="pp-debounced-handle__hint">{hint}</p>
      ) : null}
    </div>
  );
}

export default DebouncedHandleField;
