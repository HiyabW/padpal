import React from 'react';
import { useNavigate } from 'react-router-dom';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { ROUTES } from '../../../navigation';
import './FeedSettingsSheet.css';

export type FeedSettingsSheetProps = {
  open: boolean;
  onClose: () => void;
};

const PREFERENCE_ROWS = [
  { id: 'gender', label: 'Gender Preferences', focus: 'gender' },
  { id: 'city', label: 'City Preferences', focus: 'city' },
  { id: 'move', label: 'Current Moving Date', focus: 'move' },
  { id: 'age', label: 'Age Preferences', focus: 'age' },
] as const;

/**
 * Preference picker opened from the feed filter/settings control (KAN-9 screenshots).
 * Rows deep-link into Edit Profile until dedicated preference sheets exist.
 */
function FeedSettingsSheet({ open, onClose }: FeedSettingsSheetProps) {
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div className="pp-feed-settings" role="presentation">
      <button
        type="button"
        className="pp-feed-settings__backdrop"
        aria-label="Close preferences"
        onClick={onClose}
      />
      <div
        className="pp-feed-settings__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Feed preferences"
      >
        <ul className="pp-feed-settings__list">
          {PREFERENCE_ROWS.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className="pp-feed-settings__row"
                onClick={() => {
                  onClose();
                  navigate(`${ROUTES.EDIT_PROFILE}?focus=${row.focus}`);
                }}
              >
                <span>{row.label}</span>
                <ChevronRightRoundedIcon fontSize="small" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default FeedSettingsSheet;
