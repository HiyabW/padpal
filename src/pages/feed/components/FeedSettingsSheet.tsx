/**
 * @fileoverview Feed filter bottom sheet: verified-only toggle plus gender, neighborhood
 * and age editors that save to the profile.
 */

import React, { useEffect, useRef, useState } from 'react';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import { apiFetch } from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import GenderPrefsStep from '../../onboarding/steps/GenderPrefsStep';
import CityStep from '../../onboarding/steps/CityStep';
import RangeStep from '../../onboarding/steps/RangeStep';
import { DEFAULT_AGE_PREFS } from '../../onboarding/steps';
import type { SliderRangeAnswer } from '../../../types/survey';
import {
  type FeedPreferenceId,
  readAgePreferences,
  readStringList,
  summarizePreference,
} from './feedPreferenceHelpers';
import { useSheetSwipeDown } from '../../../components/swipe/useSheetSwipeDown';
import './FeedSettingsSheet.css';

export type FeedSettingsSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Called after a successful preference save so feed can reload. */
  onPreferencesSaved?: () => void;
  /** Saved on the profile. Off shows everyone; on keeps verified people. */
  verifiedOnly?: boolean;
  onVerifiedOnlyChange?: (next: boolean) => void;
};

type FeedFilterId = Exclude<FeedPreferenceId, 'move'>;
type PanelId = 'menu' | FeedFilterId;

/** Keep in sync with `--pp-motion-sheet-duration` (0.34s). */
const SHEET_MOTION_MS = 340;

const PREFERENCE_ROWS: Array<{
  id: FeedFilterId;
  label: string;
  subtitle: string;
}> = [
  {
    id: 'gender',
    label: 'Gender',
    subtitle: 'Who you want to be matched with',
  },
  {
    id: 'city',
    label: 'Neighborhood',
    subtitle: 'Where you want to live',
  },
  {
    id: 'age',
    label: 'Age range',
    subtitle: 'Roommate ages to include',
  },
];

const AGE_FILTER_MIN = 18;
const AGE_FILTER_MAX = 60;

const PANEL_TITLES: Record<PanelId, string> = {
  menu: 'Filters',
  gender: 'Gender',
  city: 'Neighborhood',
  age: 'Age range',
};

/**
 * Instagram-grade feed filter sheet (KAN-100): bottom sheet with drill-in editors that PATCH /auth/profile.
 * @param props - open, onClose, onPreferencesSaved, verifiedOnly and onVerifiedOnlyChange.
 * @returns The sheet, or null when closed.
 */
function FeedSettingsSheet({
  open,
  onClose,
  onPreferencesSaved,
  verifiedOnly = false,
  onVerifiedOnlyChange,
}: FeedSettingsSheetProps) {
  const { user, refreshUser } = useAuth();
  const userRecord = (user ?? null) as Record<string, unknown> | null;

  const [panel, setPanel] = useState<PanelId>('menu');
  /** Drill-in slides L→R; back reverses R→L. */
  const [paneDirection, setPaneDirection] = useState<'forward' | 'back'>(
    'forward'
  );
  const [rendered, setRendered] = useState(false);
  const [entered, setEntered] = useState(false);
  const [genderPreferences, setGenderPreferences] = useState<string[]>([]);
  const [city, setCity] = useState<string[]>([]);
  const [neighborhoodId, setNeighborhoodId] = useState('');
  const [agePreferences, setAgePreferences] = useState<SliderRangeAnswer>({
    ...DEFAULT_AGE_PREFS,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const enterFrameRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const sheetRef = useRef<HTMLDivElement | null>(null);

  /**
   * Runs a state update two frames later so the enter transition plays.
   * @param apply - Update to run.
   */
  const scheduleEntered = (apply: () => void) => {
    if (enterFrameRef.current != null) {
      window.cancelAnimationFrame(enterFrameRef.current);
    }
    enterFrameRef.current = window.requestAnimationFrame(() => {
      enterFrameRef.current = window.requestAnimationFrame(() => {
        enterFrameRef.current = null;
        apply();
      });
    });
  };

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      setRendered(true);
      setPanel('menu');
      setError('');
      setSaving(false);
      setEntered(false);

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      /**
       * Closes the sheet on Escape.
       * @param event - Key press.
       */
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') onCloseRef.current();
      };
      window.addEventListener('keydown', onKeyDown);
      scheduleEntered(() => setEntered(true));
      return () => {
        if (enterFrameRef.current != null) {
          window.cancelAnimationFrame(enterFrameRef.current);
          enterFrameRef.current = null;
        }
        window.removeEventListener('keydown', onKeyDown);
        document.body.style.overflow = previousOverflow;
      };
    }

    if (!wasOpenRef.current) return undefined;
    wasOpenRef.current = false;
    setEntered(false);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setPanel('menu');
      setError('');
      setSaving(false);
    }, SHEET_MOTION_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useSheetSwipeDown({
    enabled: open && entered,
    onClose: () => onCloseRef.current(),
    sheetRef,
  });

  useEffect(() => {
    if (!open || panel === 'menu') return;
    setError('');
    setGenderPreferences(readStringList(userRecord?.genderPreferences));
    setCity(readStringList(userRecord?.city));
    setNeighborhoodId(
      typeof userRecord?.neighborhoodId === 'string' ? userRecord.neighborhoodId : ''
    );
    setAgePreferences(readAgePreferences(userRecord?.agePreferences));
  }, [open, panel, userRecord]);

  if (!rendered) return null;

  /**
   * Saves filter fields to the profile, refreshes the user and returns to the menu.
   * @param payload - Profile fields to PATCH.
   * @returns True when saved.
   */
  async function savePayload(payload: Record<string, unknown>) {
    setSaving(true);
    setError('');
    try {
      const response = await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        error?: { message?: string } | string;
      };
      if (!response.ok) {
        const nested =
          typeof data.error === 'object' && data.error
            ? data.error.message
            : undefined;
        throw new Error(
          data.message ||
            (typeof data.error === 'string' ? data.error : nested) ||
            'Could not save preferences.'
        );
      }
      await refreshUser();
      onPreferencesSaved?.();
      setPanel('menu');
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save preferences.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  /**
   * Flips the verified-only filter at once and reverts it if saving fails.
   */
  async function toggleVerified() {
    if (saving) return;
    const next = !verifiedOnly;
    onVerifiedOnlyChange?.(next);
    const saved = await savePayload({ verifiedOnly: next });
    if (!saved) onVerifiedOnlyChange?.(!next);
  }

  /**
   * Validates and saves the open editor, or closes the sheet from the menu.
   */
  function handleDone() {
    if (panel === 'menu') {
      onClose();
      return;
    }

    if (panel === 'gender') {
      if (genderPreferences.length === 0) {
        setError('Select at least one option.');
        return;
      }
      void savePayload({ genderPreferences });
      return;
    }

    if (panel === 'city') {
      if (!neighborhoodId) {
        setError('Choose a neighborhood in Los Angeles or New York.');
        return;
      }
      void savePayload({
        neighborhoodId,
        city: city.length ? city : ['Los Angeles'],
      });
      return;
    }

    if (
      agePreferences.min < AGE_FILTER_MIN ||
      agePreferences.max > AGE_FILTER_MAX ||
      agePreferences.min > agePreferences.max
    ) {
      setError(`Use an age range between ${AGE_FILTER_MIN} and ${AGE_FILTER_MAX}.`);
      return;
    }
    void savePayload({
      agePreferences: [{ min: agePreferences.min, max: agePreferences.max }],
    });
  }

  /**
   * Drills into a filter editor.
   * @param next - Filter to edit.
   */
  function openPanel(next: FeedFilterId) {
    setPaneDirection('forward');
    setError('');
    setPanel(next);
  }

  /**
   * Returns to the menu, or closes the sheet from the menu.
   */
  function handleBack() {
    if (panel === 'menu') {
      onClose();
      return;
    }
    setError('');
    setPaneDirection('back');
    setPanel('menu');
  }

  const isEditor = panel !== 'menu';
  const paneClass =
    paneDirection === 'back'
      ? 'pp-feed-settings__pane pp-feed-settings__pane--back'
      : 'pp-feed-settings__pane pp-feed-settings__pane--forward';

  return (
    <div
      className={`pp-feed-settings${entered ? ' is-entered' : ''}`}
      role="presentation"
    >
      <button
        type="button"
        className="pp-feed-settings__backdrop"
        aria-label="Close filters"
        onClick={onClose}
      />
      <div
        ref={sheetRef}
        className="pp-feed-settings__sheet"
        role="dialog"
        aria-modal="true"
        aria-label={PANEL_TITLES[panel]}
      >
        <div className="pp-feed-settings__grabber" aria-hidden="true" />

        <header className="pp-feed-settings__header">
          {isEditor ? (
            <button
              type="button"
              className="pp-feed-settings__iconBtn"
              aria-label="Back to filters"
              onClick={handleBack}
            >
              <ArrowBackIosNewRoundedIcon
                sx={{ fontSize: 'var(--pp-icon-sm)' }}
              />
            </button>
          ) : (
            <button
              type="button"
              className="pp-feed-settings__iconBtn"
              aria-label="Close filters"
              onClick={onClose}
            >
              <CloseRoundedIcon sx={{ fontSize: 'var(--pp-icon-md)' }} />
            </button>
          )}

          <h2>{PANEL_TITLES[panel]}</h2>

          {isEditor ? (
            <button
              type="button"
              className="pp-feed-settings__done"
              onClick={handleDone}
              disabled={saving}
            >
              {saving ? 'Saving' : 'Done'}
            </button>
          ) : (
            <span className="pp-feed-settings__headerSpacer" aria-hidden="true" />
          )}
        </header>

        <div className="pp-feed-settings__scroll" key={panel}>
          {panel === 'menu' ? (
            <section
              className={`pp-feed-settings__section ${paneClass}`}
              aria-label="Filter options"
            >
              <p className="pp-feed-settings__sectionTitle">Preferences</p>
              <ul className="pp-feed-settings__list">
                <li>
                  <button
                    type="button"
                    className={`pp-feed-settings__row pp-feed-settings__verified${
                      verifiedOnly ? ' is-on' : ''
                    }`}
                    aria-pressed={verifiedOnly}
                    disabled={saving}
                    onClick={() => {
                      void toggleVerified();
                    }}
                  >
                    <span className="pp-feed-settings__rowCopy">
                      <span className="pp-feed-settings__rowLabel pp-feed-settings__verifiedLabel">
                        <VerifiedRoundedIcon
                          className="pp-feed-settings__verifiedIcon"
                          sx={{ fontSize: 'var(--pp-icon-sm)' }}
                        />
                        Verified
                      </span>
                      <span className="pp-feed-settings__rowMeta">
                        Only show verified people
                      </span>
                    </span>
                  </button>
                </li>
                {PREFERENCE_ROWS.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      className="pp-feed-settings__row"
                      onClick={() => openPanel(row.id)}
                    >
                      <span className="pp-feed-settings__rowCopy">
                        <span className="pp-feed-settings__rowLabel">
                          {row.label}
                        </span>
                        <span className="pp-feed-settings__rowMeta">
                          {summarizePreference(row.id, userRecord)}
                        </span>
                      </span>
                      <ChevronRightRoundedIcon
                        sx={{ fontSize: 'var(--pp-icon-md)' }}
                        aria-hidden
                      />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="pp-feed-settings__footnote">
                Gender, neighborhood, age, and verified save to your profile.
                Change your move-in date in profile settings.
              </p>
            </section>
          ) : (
            <div className={`pp-feed-settings__editor ${paneClass}`}>
              <p className="pp-feed-settings__editorLead">
                {PREFERENCE_ROWS.find((row) => row.id === panel)?.subtitle}
              </p>

              {panel === 'gender' ? (
                <GenderPrefsStep
                  value={genderPreferences}
                  onChange={setGenderPreferences}
                />
              ) : null}
              {panel === 'city' ? (
                <CityStep
                  neighborhoodId={neighborhoodId}
                  onChange={(neighborhood) => {
                    setNeighborhoodId(neighborhood?.id || '');
                    setCity(neighborhood ? [neighborhood.city] : []);
                  }}
                />
              ) : null}
              {panel === 'age' ? (
                <RangeStep
                  value={agePreferences}
                  onChange={setAgePreferences}
                  minBound={AGE_FILTER_MIN}
                  maxBound={AGE_FILTER_MAX}
                  minLabel="Minimum age"
                  maxLabel="Maximum age"
                />
              ) : null}

              {error ? (
                <p className="pp-feed-settings__error" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default FeedSettingsSheet;
