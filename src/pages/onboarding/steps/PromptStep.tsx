import React from 'react';
import { FormField } from '../../../components/ui';
import { Skeleton } from '../../../components/skeleton';
import type { PromptCatalogEntry } from '../../../api/prompts';
import './steps.css';

export type PromptStepProps = {
  catalog: PromptCatalogEntry[];
  selectedId: string;
  value: string;
  loading?: boolean;
  error?: string;
  onSelect: (entry: PromptCatalogEntry) => void;
  onChange: (value: string) => void;
};

function PromptStep({
  catalog,
  selectedId,
  value,
  loading = false,
  error = '',
  onSelect,
  onChange,
}: PromptStepProps) {
  const selected =
    catalog.find((entry) => entry.id === selectedId) || catalog[0] || null;
  const label = selected
    ? `${selected.emoji ? `${selected.emoji} ` : ''}${selected.prompt}`
    : 'Fun question';

  return (
    <div className="pp-onboarding-step pp-onboarding-step--stack">
      {loading && !catalog.length ? (
        <div
          className="pp-onboarding-prompt__skeleton"
          role="status"
          aria-live="polite"
          aria-busy="true"
          aria-label="Loading fun questions"
        >
          <div className="pp-onboarding-prompt__choices" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="pp-onboarding-prompt__choice pp-onboarding-prompt__choice--skeleton"
              >
                <Skeleton
                  className="pp-onboarding-prompt__skeleton-emoji"
                  variant="circle"
                  width="1.25rem"
                  height="1.25rem"
                />
                <Skeleton className="pp-onboarding-prompt__skeleton-prompt" />
              </div>
            ))}
          </div>
          <Skeleton className="pp-onboarding-prompt__skeleton-label" />
          <Skeleton className="pp-onboarding-prompt__skeleton-textarea" />
        </div>
      ) : (
        <>
          <div
            className="pp-onboarding-prompt__choices"
            role="listbox"
            aria-label="Choose a fun question"
          >
            {catalog.map((entry) => {
              const active = entry.id === selected?.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`pp-onboarding-prompt__choice${
                    active ? ' pp-onboarding-prompt__choice--active' : ''
                  }`}
                  onClick={() => onSelect(entry)}
                >
                  <span aria-hidden="true">{entry.emoji || '💬'}</span>
                  <span>{entry.prompt}</span>
                </button>
              );
            })}
          </div>

          <FormField id="fun-prompt" label={label} error={error}>
            <textarea
              id="fun-prompt"
              className={`pp-onboarding-prompt__textarea${
                error ? ' pp-onboarding-prompt__textarea--error' : ''
              }`}
              value={value}
              rows={4}
              maxLength={280}
              placeholder="Your answer"
              aria-invalid={Boolean(error) || undefined}
              onChange={(event) => onChange(event.target.value)}
            />
          </FormField>
        </>
      )}
      <p className="pp-onboarding-step__hint">
        Required — pick any question. Your answer shows on your feed card between
        photos.
      </p>
    </div>
  );
}

export default PromptStep;
