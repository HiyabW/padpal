import React from 'react';
import { useNavigate } from 'react-router-dom';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import { ROUTES } from '../../../navigation';
import './FeedChrome.css';

export type FeedChromeProps = {
  /** 0–100 scroll progress for the active card. */
  progress: number;
  onUndo?: () => void;
  canUndo?: boolean;
};

/**
 * Home-feed top chrome from KAN-9 `home-feed.png`:
 * PadPal (left) + undo/menu (right), then a thin scroll progress track below.
 */
function FeedChrome({ progress, onUndo, canUndo = false }: FeedChromeProps) {
  const navigate = useNavigate();
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <header className="pp-feed-chrome">
      <div className="pp-feed-chrome__row">
        <p className="pp-feed-chrome__brand" aria-label="PadPal">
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
            <UndoRoundedIcon fontSize="small" />
          </button>
          <button
            type="button"
            className="pp-feed-chrome__icon-btn"
            aria-label="Settings"
            onClick={() => navigate(ROUTES.EDIT_PROFILE)}
          >
            <MenuRoundedIcon fontSize="small" />
          </button>
        </div>
      </div>
      <div
        className="pp-feed-chrome__progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
        aria-label="Profile scroll progress"
      >
        <div
          className="pp-feed-chrome__progress-fill"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </header>
  );
}

export default FeedChrome;
