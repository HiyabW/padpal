/**
 * @fileoverview One-time feed intro dialog shown after signup, offering to set up filters.
 */

import React, { useEffect, useRef, useState } from 'react';
import { PrimaryButton } from '../../../components/ui';
import './FeedIntro.css';

/** Matches `--pp-motion-fade-duration` (0.22s), plus a little paint buffer. */
const FEED_INTRO_FADE_MS = 240;

export type FeedIntroProps = {
  open: boolean;
  onDismiss: () => void;
  onSetup: () => void;
};

/**
 * Whether the user asked for reduced motion.
 * @returns True when reduced motion is on.
 */
function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/**
 * Intro dialog that fades in and out, locks page scroll and closes on Escape or backdrop tap.
 * @param props - open, onDismiss and onSetup.
 * @returns The dialog, or null when closed.
 */
function FeedIntro({ open, onDismiss, onSetup }: FeedIntroProps) {
  const [rendered, setRendered] = useState(open);
  const [entered, setEntered] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closingRef = useRef(false);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      const timer = window.setTimeout(() => setRendered(false), FEED_INTRO_FADE_MS);
      return () => window.clearTimeout(timer);
    }

    closingRef.current = false;
    setRendered(true);
    if (prefersReducedMotion()) {
      setEntered(true);
      return undefined;
    }

    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [open]);

  useEffect(() => {
    if (!rendered) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
    };
  }, [rendered]);

  useEffect(() => {
    if (!rendered) return undefined;
    /**
     * Dismisses on Escape.
     * @param event - Key press.
     */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') beginClose(onDismiss);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rendered, onDismiss]);

  /**
   * Fades the dialog out, then runs the callback.
   * @param done - Called once the fade finishes.
   */
  function beginClose(done: () => void) {
    if (closingRef.current) return;
    closingRef.current = true;
    setEntered(false);
    window.setTimeout(done, prefersReducedMotion() ? 0 : FEED_INTRO_FADE_MS);
  }

  if (!rendered && !open) return null;

  return (
    <div className={`pp-feed-intro${entered ? ' is-entered' : ''}`} role="presentation">
      <button
        type="button"
        className="pp-feed-intro__backdrop"
        aria-label="Dismiss intro"
        onClick={() => beginClose(onDismiss)}
      />
      <div
        ref={dialogRef}
        className="pp-feed-intro__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pp-feed-intro-title"
        aria-describedby="pp-feed-intro-body"
        tabIndex={-1}
      >
        <h2 id="pp-feed-intro-title">Before you swipe</h2>
        <div id="pp-feed-intro-body">
          <p>Add cleanliness, guests, smoking, and pets for better matches.</p>
          <p>Verify your identity to help keep you and others safe.</p>
        </div>
        <div className="pp-feed-intro__actions">
          <PrimaryButton fullWidth onClick={() => beginClose(onSetup)}>
            Set this up
          </PrimaryButton>
          <PrimaryButton variant="ghost" fullWidth onClick={() => beginClose(onDismiss)}>
            Not now
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

export default FeedIntro;
