/**
 * @fileoverview Fun prompts step: pick prompts from the catalog and answer them in a sheet.
 */

import React, { useEffect, useState } from 'react';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { PrimaryButton } from '../../../components/ui';
import { Skeleton } from '../../../components/skeleton';
import {
  MAX_PROMPT_ANSWERS,
  countAnsweredPrompts,
  type PromptCatalogEntry,
} from '../../../api/prompts';
import './steps.css';

export type PromptStepProps = {
  catalog: PromptCatalogEntry[];
  answers: Record<string, string>;
  loading?: boolean;
  error?: string;
  maxAnswers?: number;
  onChange: (answers: Record<string, string>) => void;
};

/**
 * Prompt list with an answer sheet.
 * @param props - Catalog, answers, loading and error state, maxAnswers and onChange.
 * @returns The step body.
 */
function PromptStep({
  catalog,
  answers,
  loading = false,
  error = '',
  maxAnswers = MAX_PROMPT_ANSWERS,
  onChange,
}: PromptStepProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftEntry, setDraftEntry] = useState<PromptCatalogEntry | null>(null);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [entered, setEntered] = useState(false);

  const answeredCount = countAnsweredPrompts(answers);
  const atMax = answeredCount >= maxAnswers;
  const answeredEntries = catalog.filter((entry) =>
    Boolean(String(answers[entry.id] || '').trim())
  );

  useEffect(() => {
    if (!sheetOpen) {
      setEntered(false);
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    /**
     * Closes the sheet on Escape.
     * @param event - Key press.
     */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSheet();
    };
    window.addEventListener('keydown', onKeyDown);
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [sheetOpen]);

  /**
   * Opens the answer sheet for a prompt.
   * @param entry - Prompt.
   */
  const openSheet = (entry: PromptCatalogEntry) => {
    const existing = String(answers[entry.id] || '').trim();
    if (!existing && atMax) return;
    setDraftEntry(entry);
    setDraftAnswer(existing);
    setSheetOpen(true);
  };

  /**
   * Closes the answer sheet.
   */
  const closeSheet = () => {
    setSheetOpen(false);
    setDraftEntry(null);
    setDraftAnswer('');
  };

  /**
   * Saves the drafted answer, unless the answer limit is reached.
   */
  const submitAnswer = () => {
    if (!draftEntry) return;
    const next = draftAnswer.trim();
    if (!next) return;
    const alreadyAnswered = Boolean(String(answers[draftEntry.id] || '').trim());
    if (!alreadyAnswered && atMax) return;
    onChange({
      ...answers,
      [draftEntry.id]: next,
    });
    closeSheet();
  };

  /**
   * Removes the answer for the open prompt.
   */
  const clearAnswer = () => {
    if (!draftEntry) return;
    const next = { ...answers };
    delete next[draftEntry.id];
    onChange(next);
    closeSheet();
  };

  const sheetTitle = draftEntry
    ? `${draftEntry.emoji ? `${draftEntry.emoji} ` : ''}${draftEntry.prompt}`
    : 'Your answer';
  const editingExisting = Boolean(
    draftEntry && String(answers[draftEntry.id] || '').trim()
  );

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
        </div>
      ) : (
        <>
          <div
            className="pp-onboarding-prompt__choices"
            role="listbox"
            aria-label="Choose fun questions"
            aria-multiselectable="true"
          >
            {catalog.map((entry) => {
              const answered = Boolean(String(answers[entry.id] || '').trim());
              const lockedOut = !answered && atMax;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="option"
                  aria-selected={answered}
                  aria-disabled={lockedOut}
                  disabled={lockedOut}
                  className={`pp-onboarding-prompt__choice${
                    answered ? ' pp-onboarding-prompt__choice--active' : ''
                  }${lockedOut ? ' pp-onboarding-prompt__choice--disabled' : ''}`}
                  onClick={() => openSheet(entry)}
                >
                  <span aria-hidden="true">{entry.emoji || '💬'}</span>
                  <span>{entry.prompt}</span>
                </button>
              );
            })}
          </div>

          {answeredEntries.length > 0 ? (
            <div className="pp-onboarding-prompt__previews">
              {answeredEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="pp-onboarding-prompt__preview"
                  onClick={() => openSheet(entry)}
                >
                  <span className="pp-onboarding-prompt__preview-label">
                    {entry.emoji ? `${entry.emoji} ` : ''}
                    {entry.prompt}
                  </span>
                  <span className="pp-onboarding-prompt__preview-text">
                    {answers[entry.id]}
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {error ? (
            <p className="pp-onboarding-step__error" role="alert">
              {error}
            </p>
          ) : null}
        </>
      )}
      <p className="pp-onboarding-step__hint">
        Answer at least one (up to {maxAnswers}). They show on your feed card
        between photos.
        {atMax ? ` You’ve hit the ${maxAnswers}-question limit.` : ''}
      </p>

      {sheetOpen && draftEntry ? (
        <div
          className={`pp-onboarding-prompt-sheet${entered ? ' is-entered' : ''}`}
          role="presentation"
        >
          <button
            type="button"
            className="pp-onboarding-prompt-sheet__backdrop"
            aria-label="Close answer"
            onClick={closeSheet}
          />
          <div
            className="pp-onboarding-prompt-sheet__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pp-onboarding-prompt-sheet-title"
          >
            <header className="pp-onboarding-prompt-sheet__header">
              <button
                type="button"
                className="pp-onboarding-prompt-sheet__icon"
                aria-label="Back to questions"
                onClick={closeSheet}
              >
                <ArrowBackIosNewRoundedIcon
                  sx={{ fontSize: 'var(--pp-icon-sm)' }}
                />
              </button>
              <h2 id="pp-onboarding-prompt-sheet-title">Your answer</h2>
              <button
                type="button"
                className="pp-onboarding-prompt-sheet__icon"
                aria-label="Close answer"
                onClick={closeSheet}
              >
                <CloseRoundedIcon sx={{ fontSize: 'var(--pp-icon-md)' }} />
              </button>
            </header>

            <div className="pp-onboarding-prompt-sheet__body">
              <p className="pp-onboarding-prompt-sheet__prompt">{sheetTitle}</p>
              <textarea
                id="fun-prompt"
                className="pp-onboarding-prompt__textarea"
                value={draftAnswer}
                rows={5}
                maxLength={280}
                placeholder="Your answer"
                autoFocus
                onChange={(event) => setDraftAnswer(event.target.value)}
              />
              <PrimaryButton
                type="button"
                fullWidth
                disabled={!draftAnswer.trim()}
                onClick={submitAnswer}
              >
                Submit
              </PrimaryButton>
              {editingExisting ? (
                <button
                  type="button"
                  className="pp-onboarding-prompt-sheet__clear"
                  onClick={clearAnswer}
                >
                  Clear answer
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default PromptStep;
