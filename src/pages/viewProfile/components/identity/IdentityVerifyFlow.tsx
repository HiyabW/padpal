/**
 * @fileoverview Stripe Identity verification: opens Stripe's hosted flow and, on return,
 * polls until the API marks the user verified.
 */

import React, { useEffect, useRef, useState } from 'react';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import { ApiError, apiFetch } from '../../../../api/client';
import { PrimaryButton } from '../../../../components/ui';
import './IdentityVerifyFlow.css';

export type IdentityVerifiedPatch = {
  isVerified: true;
  identityVerified: true;
  verificationStatus: 'complete';
  identityVerifiedAt: string;
};

type IdentityVerifyFlowProps = {
  verified: boolean;
  onVerified: (patch: IdentityVerifiedPatch) => void;
};

/**
 * User-facing message for a failed Stripe session request.
 * @param err - Thrown error.
 * @returns The message.
 */
function readError(err: unknown): string {
  if (err instanceof ApiError) return err.message || 'Could not open Stripe.';
  if (err instanceof Error && err.message) return err.message;
  return 'Could not open Stripe.';
}

/**
 * Whether the page loaded from Stripe's return URL.
 * @returns True when `?identity=return` is present.
 */
function returningFromStripe(): boolean {
  return new URLSearchParams(window.location.search).get('identity') === 'return';
}

/**
 * Verify button, waiting state and result message.
 * @param props - verified flag and onVerified.
 * @returns The verification panel.
 */
function IdentityVerifyFlow({ verified, onVerified }: IdentityVerifyFlowProps) {
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;

  useEffect(() => {
    if (verified || !returningFromStripe()) return undefined;
    let stopped = false;
    let attempts = 0;

    /**
     * Checks verification status, retrying for a while after the Stripe return.
     * @returns Resolves when done.
     */
    const poll = async () => {
      if (stopped) return;
      attempts += 1;
      setWaiting(true);
      try {
        const response = await apiFetch('/auth/me');
        const body = (await response.json()) as {
          user?: { isVerified?: boolean; identityVerifiedAt?: string | null };
        };
        if (body.user?.isVerified) {
          onVerifiedRef.current({
            isVerified: true,
            identityVerified: true,
            verificationStatus: 'complete',
            identityVerifiedAt: body.user.identityVerifiedAt || new Date().toISOString(),
          });
          return;
        }
      } catch (err) {
        if (!stopped) setMessage(readError(err));
      }
      if (!stopped && attempts < 8) {
        window.setTimeout(poll, 1500);
      } else if (!stopped) {
        setWaiting(false);
        setMessage('Stripe has not confirmed this check yet.');
      }
    };

    void poll();
    return () => {
      stopped = true;
    };
  }, [verified]);

  /**
   * Creates a Stripe Identity session and redirects to it.
   */
  async function start() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await apiFetch('/auth/identity/session', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const body = (await response.json()) as {
        url?: string;
        isVerified?: boolean;
        identityVerifiedAt?: string | null;
      };
      if (body.isVerified) {
        onVerified({
          isVerified: true,
          identityVerified: true,
          verificationStatus: 'complete',
          identityVerifiedAt: body.identityVerifiedAt || new Date().toISOString(),
        });
        return;
      }
      if (body.url) {
        window.location.assign(body.url);
        return;
      }
      setMessage('Could not open Stripe.');
    } catch (err) {
      setMessage(readError(err));
    } finally {
      setBusy(false);
    }
  }

  if (verified) {
    return (
      <div className="pp-verify">
        <div className="pp-verify__result">
          <span className="pp-verify__mark" aria-hidden>
            <VerifiedRoundedIcon />
          </span>
          <p className="pp-verify__lead">
            You’re verified. The badge shows next to your name and age.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="pp-verify">
      <p className="pp-verify__lead">
        Stripe checks a government ID and a selfie. PadPal only learns whether
        the check passed.
      </p>
      <ol className="pp-verify__steps">
        <li>
          <span className="pp-verify__step-index">1</span>
          Continue to Stripe
        </li>
        <li>
          <span className="pp-verify__step-index">2</span>
          Photograph your ID and take a selfie
        </li>
      </ol>
      {message ? <p className="pp-verify__status">{message}</p> : null}
      <PrimaryButton type="button" fullWidth disabled={busy || waiting} onClick={() => void start()}>
        {waiting ? 'Checking with Stripe' : busy ? 'Opening Stripe' : 'Continue'}
      </PrimaryButton>
    </div>
  );
}

export default IdentityVerifyFlow;
