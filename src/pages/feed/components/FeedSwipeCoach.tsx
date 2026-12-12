/**
 * @fileoverview First-run swipe hint: a sheet explaining swipes and a hand that follows the preview drag.
 */

import React from 'react';
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded';
import { PrimaryButton } from '../../../components/ui';
import './FeedSwipeCoach.css';

export type FeedCoachPhase = 'left' | 'right';

type FeedSwipeCoachProps = {
  open: boolean;
  phase: FeedCoachPhase;
  onDone: () => void;
};

/**
 * Swipe hint sheet with a live "showing a pass/match" status.
 * @param props - open, current phase and onDone.
 * @returns The sheet, or null when closed.
 */
function FeedSwipeCoach({ open, phase, onDone }: FeedSwipeCoachProps) {
  if (!open) return null;

  const phaseLabel = phase === 'left' ? 'Pass' : 'Match';

  return (
    <div className="pp-feed-coach">
      <div className="pp-feed-coach__blocker" />
      <section
        className="pp-feed-coach__sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pp-feed-coach-title"
        aria-describedby="pp-feed-coach-body"
      >
        <p className="pp-feed-coach__kicker">How matching works</p>
        <h2 id="pp-feed-coach-title">Swipe to choose</h2>
        <p id="pp-feed-coach-body">
          Swipe right and let go to match. Swipe left and let go to pass. This
          preview won't choose for you.
        </p>
        <p className="pp-feed-coach__status" aria-live="polite">
          <span className={`pp-feed-coach__status-dot pp-feed-coach__status-dot--${phase}`} />
          Showing a {phaseLabel.toLowerCase()}
        </p>
        <PrimaryButton fullWidth autoFocus onClick={onDone}>
          Got it
        </PrimaryButton>
      </section>
    </div>
  );
}

type FeedCoachHandProps = {
  phase: FeedCoachPhase;
};

/**
 * Pointer hand and Pass/Match pill drawn over the card during the preview drag.
 * @param props - phase: which way the card is moving.
 * @returns The hand overlay.
 */
export function FeedCoachHand({ phase }: FeedCoachHandProps) {
  const label = phase === 'left' ? 'Pass' : 'Match';

  return (
    <div className={`pp-feed-coach-hand pp-feed-coach-hand--${phase}`} aria-hidden="true">
      <span className="pp-feed-coach-hand__pill">{label}</span>
      <span className="pp-feed-coach-hand__pointer">
        <span className="pp-feed-coach-hand__ring" />
        <TouchAppRoundedIcon />
      </span>
    </div>
  );
}

export default FeedSwipeCoach;
