/**
 * @fileoverview Feed card action buttons: Reject, Match and Report.
 */

import React from 'react';
import './ActionBar.css';

type ActionBarProps = {
  onReject?: () => void;
  onMatch?: () => void;
  onReport?: () => void;
  disabled?: boolean;
  className?: string;
};

/**
 * Feed card actions (KAN-9 mockup): circular Reject / Match buttons and a quiet Report link.
 * @param props - onReject, onMatch, onReport handlers, disabled flag and extra className.
 * @returns The action bar.
 */
const ActionBar = ({
  onReject,
  onMatch,
  onReport,
  disabled = false,
  className = '',
}: ActionBarProps) => {
  const classNames = ['pp-action-bar', disabled && 'pp-action-bar--disabled', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classNames}>
      <div className="pp-action-bar__row">
        <button
          type="button"
          className="pp-action-bar__circle pp-action-bar__circle--reject"
          onClick={onReject}
          aria-label="Reject"
        >
          <span className="pp-action-bar__circle-icon" aria-hidden="true">
            👎
          </span>
          <span className="pp-action-bar__circle-label">Reject</span>
        </button>
        <button
          type="button"
          className="pp-action-bar__circle pp-action-bar__circle--match"
          onClick={onMatch}
          aria-label="Match"
        >
          <span className="pp-action-bar__circle-icon" aria-hidden="true">
            💛
          </span>
          <span className="pp-action-bar__circle-label">Match</span>
        </button>
      </div>
      <button
        type="button"
        className="pp-action-bar__report"
        onClick={onReport}
        aria-label="Report user"
      >
        Report User
      </button>
    </div>
  );
};

export default ActionBar;
