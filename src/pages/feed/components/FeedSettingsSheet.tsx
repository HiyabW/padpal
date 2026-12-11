import React, { useEffect, useState } from 'react';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import { apiFetch } from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import GenderPrefsStep from '../../onboarding/steps/GenderPrefsStep';
import CityStep from '../../onboarding/steps/CityStep';
import MoveInStep from '../../onboarding/steps/MoveInStep';
import RangeStep from '../../onboarding/steps/RangeStep';
import {
  isFutureMoveInDate,
  localDateToUtcPayload,
  normalizeFlexibilityMonths,
  utcPayloadToLocalDate,
} from '../../onboarding/steps/datePillHelpers';
import { DEFAULT_AGE_PREFS } from '../../onboarding/steps';
import type { SliderRangeAnswer } from '../../../types/survey';
import {
  type FeedPreferenceId,
  readAgePreferences,
  readStringList,
  summarizePreference,
} from './feedPreferenceHelpers';
import './FeedSettingsSheet.css';

export type FeedSettingsSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Called after a successful preference save so feed can reload. */
  onPreferencesSaved?: () => void;
  /** Session-only. Off shows everyone; on keeps verified people. */
  verifiedOnly?: boolean;
  onVerifiedOnlyChange?: (next: boolean) => void;
};

type PanelId = 'menu' | FeedPreferenceId;

const PREFERENCE_ROWS: Array<{
  id: FeedPreferenceId;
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
    id: 'move',
    label: 'Move-in date',
    subtitle: 'When you need a place',
  },
  {
    id: 'age',
    label: 'Age range',
    subtitle: 'Roommate ages to include',
  },
];

const PANEL_TITLES: Record<PanelId, string> = {
  menu: 'Filters',
  gender: 'Gender',
  city: 'Neighborhood',
  move: 'Move-in date',
  age: 'Age range',
};

/**
 * Instagram-grade feed filter sheet (KAN-100).
 * Bottom sheet + drill-in editors → PATCH /auth/profile.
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
  const [entered, setEntered] = useState(false);
  const [genderPreferences, setGenderPreferences] = useState<string[]>([]);
  const [city, setCity] = useState<string[]>([]);
  const [neighborhoodId, setNeighborhoodId] = useState('');
  const [moveDate, setMoveDate] = useState<Date | null>(null);
  const [moveFlexibility, setMoveFlexibility] = useState(1);
  const [agePreferences, setAgePreferences] = useState<SliderRangeAnswer>({
    ...DEFAULT_AGE_PREFS,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setPanel('menu');
      setError('');
      setSaving(false);
      setEntered(false);
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || panel === 'menu') return;
    setError('');
    setGenderPreferences(readStringList(userRecord?.genderPreferences));
    setCity(readStringList(userRecord?.city));
    setNeighborhoodId(
      typeof userRecord?.neighborhoodId === 'string' ? userRecord.neighborhoodId : ''
    );
    setMoveDate(utcPayloadToLocalDate(userRecord?.expectedMoveOut));
    setMoveFlexibility(
      normalizeFlexibilityMonths(userRecord?.moveInFlexibilityMonths)
    );
    setAgePreferences(readAgePreferences(userRecord?.agePreferences));
  }, [open, panel, userRecord]);

  if (!open) return null;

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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  }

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

    if (panel === 'move') {
      if (!moveDate) {
        setError('Pick a move-in date.');
        return;
      }
      if (!isFutureMoveInDate(moveDate)) {
        setError('Move-in date must be in the future.');
        return;
      }
      void savePayload({
        expectedMoveOut: localDateToUtcPayload(moveDate),
        moveInFlexibilityMonths: normalizeFlexibilityMonths(moveFlexibility),
      });
      return;
    }

    if (
      agePreferences.min < 18 ||
      agePreferences.max > 60 ||
      agePreferences.min > agePreferences.max
    ) {
      setError('Use an age range between 18 and 60.');
      return;
    }
    void savePayload({
      agePreferences: [{ min: agePreferences.min, max: agePreferences.max }],
    });
  }

  function handleBack() {
    if (panel === 'menu') {
      onClose();
      return;
    }
    setError('');
    setPanel('menu');
  }

  const isEditor = panel !== 'menu';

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
              className="pp-feed-settings__section pp-feed-settings__pane"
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
                    onClick={() => onVerifiedOnlyChange?.(!verifiedOnly)}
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
                      onClick={() => setPanel(row.id)}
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
                Gender, neighborhood, move-in, and age save to your profile.
                Verified applies to this visit only.
              </p>
            </section>
          ) : (
            <div className="pp-feed-settings__editor pp-feed-settings__pane">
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
              {panel === 'move' ? (
                <MoveInStep
                  compact
                  value={moveDate}
                  flexibilityMonths={moveFlexibility}
                  onChange={setMoveDate}
                  onFlexibilityChange={setMoveFlexibility}
                />
              ) : null}
              {panel === 'age' ? (
                <RangeStep
                  value={agePreferences}
                  onChange={setAgePreferences}
                  minBound={18}
                  maxBound={60}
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
