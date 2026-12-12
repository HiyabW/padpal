/**
 * @fileoverview First-visit Rooms picker: choose between listing a vacancy and filling one.
 */

import React, { useState } from 'react';
import { PrimaryButton, SelectionPill } from '../../components/ui';
import { ROOMS_MODE_OPTIONS, type RoomsMode } from './mode';
import './rooms.css';

export type ModeEntryProps = {
  saving?: boolean;
  error?: string;
  onConfirm: (mode: RoomsMode) => void;
};

/**
 * Mode picker with a Continue button.
 * @param props - saving flag, error text and onConfirm.
 * @returns The picker section.
 */
function ModeEntry({ saving = false, error = '', onConfirm }: ModeEntryProps) {
  const [selected, setSelected] = useState<RoomsMode | null>(null);

  return (
    <section className="pp-rooms-entry" aria-labelledby="rooms-mode-title">
      <div className="pp-rooms-entry__copy">
        <h1 id="rooms-mode-title" className="pp-rooms-entry__title">
          How do you want to use Rooms?
        </h1>
        <p className="pp-rooms-entry__subtitle">
          Pick one path. You can&apos;t be listing a vacancy and seeking one at
          the same time.
        </p>
      </div>

      <div className="pp-rooms-entry__choices" role="group" aria-label="Rooms mode">
        {ROOMS_MODE_OPTIONS.map((option) => (
          <SelectionPill
            key={option.id}
            selected={selected === option.id}
            disabled={saving}
            className="pp-rooms-entry__choice"
            onClick={() => setSelected(option.id)}
          >
            <span className="pp-rooms-entry__choice-title">{option.title}</span>
            <span className="pp-rooms-entry__choice-subtitle">{option.subtitle}</span>
          </SelectionPill>
        ))}
      </div>

      {error ? (
        <p className="pp-rooms-entry__error" role="alert">
          {error}
        </p>
      ) : null}

      <PrimaryButton
        fullWidth
        loading={saving}
        disabled={!selected || saving}
        onClick={() => {
          if (selected) onConfirm(selected);
        }}
      >
        Continue
      </PrimaryButton>
    </section>
  );
}

export default ModeEntry;
