import React, { useEffect, useMemo, useState } from 'react';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { apiFetch } from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import { PrimaryButton } from '../../../components/ui';
import GenderPrefsStep from '../../onboarding/steps/GenderPrefsStep';
import CityStep from '../../onboarding/steps/CityStep';
import RangeStep from '../../onboarding/steps/RangeStep';
import { DEFAULT_AGE_PREFS } from '../../onboarding/steps';
import type { SliderRangeAnswer } from '../../../types/survey';
import {
  type FeedPreferenceId,
  moveDateToPayload,
  readAgePreferences,
  readMoveDateInput,
  readStringList,
  summarizePreference,
} from './feedPreferenceHelpers';
import './FeedSettingsSheet.css';

export type FeedSettingsSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Called after a successful preference save so feed can reload. */
  onPreferencesSaved?: () => void;
};

type PanelId = 'menu' | FeedPreferenceId;

const PREFERENCE_ROWS: Array<{ id: FeedPreferenceId; label: string }> = [
  { id: 'gender', label: 'Gender Preferences' },
  { id: 'city', label: 'City Preferences' },
  { id: 'move', label: 'Current Moving Date' },
  { id: 'age', label: 'Age Preferences' },
];

const PANEL_TITLES: Record<FeedPreferenceId, string> = {
  gender: 'Gender Preferences',
  city: 'City Preferences',
  move: 'Current Moving Date',
  age: 'Age Preferences',
};

/**
 * Feed filter sheet (KAN-100).
 * Menu → drill-in editors reused from onboarding → PATCH /auth/profile.
 */
function FeedSettingsSheet({
  open,
  onClose,
  onPreferencesSaved,
}: FeedSettingsSheetProps) {
  const { user, refreshUser } = useAuth();
  const userRecord = (user ?? null) as Record<string, unknown> | null;

  const [panel, setPanel] = useState<PanelId>('menu');
  const [genderPreferences, setGenderPreferences] = useState<string[]>([]);
  const [city, setCity] = useState<string[]>([]);
  const [moveDate, setMoveDate] = useState('');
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
    }
  }, [open]);

  useEffect(() => {
    if (!open || panel === 'menu') return;
    setError('');
    setGenderPreferences(readStringList(userRecord?.genderPreferences));
    setCity(readStringList(userRecord?.city));
    setMoveDate(readMoveDateInput(userRecord?.expectedMoveOut));
    setAgePreferences(readAgePreferences(userRecord?.agePreferences));
  }, [open, panel, userRecord]);

  const minMoveDate = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    return tomorrow.toISOString().slice(0, 10);
  }, []);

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

  function handleSave() {
    if (panel === 'gender') {
      if (genderPreferences.length === 0) {
        setError('Select at least one gender preference.');
        return;
      }
      void savePayload({ genderPreferences });
      return;
    }

    if (panel === 'city') {
      if (city.length === 0 || !city[0]?.trim()) {
        setError('Choose a city.');
        return;
      }
      void savePayload({ city });
      return;
    }

    if (panel === 'move') {
      if (!moveDate) {
        setError('Pick a moving date.');
        return;
      }
      if (moveDate < minMoveDate) {
        setError('Moving date must be in the future.');
        return;
      }
      void savePayload({ expectedMoveOut: moveDateToPayload(moveDate) });
      return;
    }

    if (panel === 'age') {
      if (
        agePreferences.min < 18 ||
        agePreferences.max > 60 ||
        agePreferences.min > agePreferences.max
      ) {
        setError('Use an age range between 18 and 60.');
        return;
      }
      void savePayload({
        agePreferences: [
          { min: agePreferences.min, max: agePreferences.max },
        ],
      });
    }
  }

  function handleBack() {
    if (panel === 'menu') {
      onClose();
      return;
    }
    setError('');
    setPanel('menu');
  }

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
        aria-label={panel === 'menu' ? 'Feed preferences' : PANEL_TITLES[panel]}
      >
        {panel !== 'menu' ? (
          <header className="pp-feed-settings__header">
            <button
              type="button"
              className="pp-feed-settings__back"
              aria-label="Back to preferences"
              onClick={handleBack}
            >
              <ArrowBackIosNewIcon sx={{ fontSize: 'var(--pp-icon-sm)' }} />
            </button>
            <h2 className="pp-feed-settings__title">{PANEL_TITLES[panel]}</h2>
          </header>
        ) : null}

        {panel === 'menu' ? (
          <ul className="pp-feed-settings__list">
            {PREFERENCE_ROWS.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  className="pp-feed-settings__row"
                  onClick={() => setPanel(row.id)}
                >
                  <span className="pp-feed-settings__rowCopy">
                    <span className="pp-feed-settings__rowLabel">{row.label}</span>
                    <span className="pp-feed-settings__rowValue">
                      {summarizePreference(row.id, userRecord)}
                    </span>
                  </span>
                  <ChevronRightRoundedIcon fontSize="small" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="pp-feed-settings__editor">
            {panel === 'gender' ? (
              <GenderPrefsStep
                value={genderPreferences}
                onChange={setGenderPreferences}
              />
            ) : null}
            {panel === 'city' ? (
              <CityStep value={city} onChange={setCity} />
            ) : null}
            {panel === 'move' ? (
              <label className="pp-feed-settings__dateField">
                <span>When do you want to move?</span>
                <input
                  type="date"
                  className="pp-feed-settings__dateInput"
                  min={minMoveDate}
                  value={moveDate}
                  onChange={(event) => setMoveDate(event.target.value)}
                />
              </label>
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

            {error ? <p className="pp-feed-settings__error">{error}</p> : null}

            <PrimaryButton
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="pp-feed-settings__save"
            >
              {saving ? 'Saving…' : 'Save'}
            </PrimaryButton>
          </div>
        )}
      </div>
    </div>
  );
}

export default FeedSettingsSheet;
