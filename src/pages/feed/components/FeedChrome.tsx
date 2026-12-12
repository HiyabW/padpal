/**
 * @fileoverview Feed top bar: PadPal wordmark, undo and filter buttons, and the card scroll progress bar.
 */

import React, { useEffect, useRef } from 'react';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import './FeedChrome.css';

export type FeedChromeProps = {
  /**
   * Live 0–100 scroll progress. Prefer a ref so the fill can track mid-scroll
   * without React re-renders every frame (critical on iOS momentum scroll).
   */
  progressRef: React.MutableRefObject<number>;
  onUndo?: () => void;
  canUndo?: boolean;
  onOpenSettings?: () => void;
};

/**
 * Home-feed top chrome from KAN-9 screenshots: PadPal (left) and undo/filter (right),
 * then a thin scroll progress track below.
 * @param props - progressRef, onUndo, canUndo and onOpenSettings.
 * @returns The top bar.
 */
function FeedChrome({
  progressRef,
  onUndo,
  canUndo = false,
  onOpenSettings,
}: FeedChromeProps) {
  const fillRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const displayRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    let lastTarget = Number.NaN;

    /**
     * Eases the progress fill toward the live scroll target each animation frame.
     */
    const tick = () => {
      const target = Math.min(100, Math.max(0, progressRef.current || 0));
      const current = displayRef.current;
      // Ease toward the live target — keeps motion smooth when samples jump.
      const next =
        Math.abs(target - current) < 0.08
          ? target
          : current + (target - current) * 0.42;
      displayRef.current = next;

      const fill = fillRef.current;
      if (fill) {
        fill.style.transform = `scaleX(${next / 100})`;
      }
      const track = trackRef.current;
      if (track && target !== lastTarget) {
        track.setAttribute('aria-valuenow', String(Math.round(target)));
        lastTarget = target;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progressRef]);

  return (
    <header className="pp-feed-chrome">
      <div className="pp-feed-chrome__row">
        <p className="pp-feed-chrome__brand pp-logo" aria-label="PadPal">
          PadPal
        </p>
        <div className="pp-feed-chrome__actions">
          <button
            type="button"
            className="pp-feed-chrome__icon-btn"
            aria-label="Undo last swipe"
            disabled={!canUndo}
            onClick={onUndo}
          >
            <UndoRoundedIcon className="pp-feed-chrome__icon" />
          </button>
          <button
            type="button"
            className="pp-feed-chrome__icon-btn"
            aria-label="Open feed preferences"
            onClick={onOpenSettings}
          >
            <TuneRoundedIcon className="pp-feed-chrome__icon" />
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        className="pp-feed-chrome__progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        aria-label="Profile scroll progress"
      >
        <div ref={fillRef} className="pp-feed-chrome__progress-fill" />
      </div>
    </header>
  );
}

export default FeedChrome;
