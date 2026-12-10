import React from 'react';
import { FormField } from '../../../components/ui';
import type { PromptCatalogEntry } from '../../../api/prompts';
import './steps.css';

export type PromptStepProps = {
  catalogEntry: PromptCatalogEntry | null;
  value: string;
  loading?: boolean;
  error?: string;
  onChange: (value: string) => void;
};

function PromptStep({
  catalogEntry,
  value,
  loading = false,
  error = '',
  onChange,
}: PromptStepProps) {
  const label = catalogEntry
    ? `${catalogEntry.emoji ? `${catalogEntry.emoji} ` : ''}${catalogEntry.prompt}`
    : 'Fun question';

  return (
    <div className="pp-onboarding-step pp-onboarding-step--stack">
      {loading && !catalogEntry ? (
        <p className="pp-onboarding-step__hint">Loading fun questions…</p>
      ) : (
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
      )}
      <p className="pp-onboarding-step__hint">
        Required — this shows on your feed card between photos.
      </p>
    </div>
  );
}

export default PromptStep;
