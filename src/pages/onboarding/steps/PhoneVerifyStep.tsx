/**
 * @fileoverview SMS code step with a resend countdown.
 */

import React from 'react';
import { FormField, TextInput, PrimaryButton } from '../../../components/ui';
import './steps.css';

export type PhoneVerifyStepProps = {
  phone: string;
  value: string;
  error?: string;
  resendSeconds?: number;
  resending?: boolean;
  onChange: (value: string) => void;
  onResend: () => void;
};

/**
 * Code input with a resend button once the cooldown ends.
 * @param props - Phone, code value, error, resend countdown/state and handlers.
 * @returns The step body.
 */
function PhoneVerifyStep({
  phone,
  value,
  error = '',
  resendSeconds = 0,
  resending = false,
  onChange,
  onResend,
}: PhoneVerifyStepProps) {
  const canResend = resendSeconds <= 0 && !resending;

  return (
    <div className="pp-onboarding-step">
      <p className="pp-onboarding-step__hint">
        Sent to <strong>{phone}</strong>
      </p>
      <FormField id="phone-code" label="Verification code" error={error}>
        <TextInput
          id="phone-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={value}
          placeholder="123456"
          error={Boolean(error)}
          onChange={(event) => {
            onChange(event.target.value.replace(/\D/g, '').slice(0, 10));
          }}
        />
      </FormField>
      <PrimaryButton
        variant="ghost"
        type="button"
        disabled={!canResend}
        loading={resending}
        onClick={onResend}
      >
        {canResend ? 'Resend code' : `Resend in ${resendSeconds}s`}
      </PrimaryButton>
    </div>
  );
}

export default PhoneVerifyStep;
