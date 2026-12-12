/**
 * @fileoverview Shared onboarding step layout: back chevron, progress bar, title and next button.
 */

import React, { type ReactNode } from 'react';
import './OnboardingShell.css';

export type OnboardingStepDirection = 'forward' | 'back';

export type OnboardingShellProps = {
  progress: number;
  title: string;
  subtitle: string;
  canGoBack: boolean;
  canContinue: boolean;
  onBack: () => void;
  onNext: () => void;
  /** Remount key for step enter micro-animation. */
  stepKey: string | number;
  stepDirection?: OnboardingStepDirection;
  children: ReactNode;
};

/**
 * Shared chrome for every slim-onboarding step (KAN-11 mockups):
 * black column, back chevron, thin progress, title/subtitle, next FAB.
 * @param props - Progress, title/subtitle, back/continue state and handlers, step key and direction, and the step body.
 * @returns The step layout.
 */
function OnboardingShell({
  progress,
  title,
  subtitle,
  canGoBack,
  canContinue,
  onBack,
  onNext,
  stepKey,
  stepDirection = 'forward',
  children,
}: OnboardingShellProps) {
  return (
    <div className="pp-onboarding pp-viewport-lock">
      <div className="pp-onboarding__shell">
        <header className="pp-onboarding__header">
          <button
            type="button"
            className="pp-onboarding__icon-btn"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Back"
          >
            <ChevronLeft />
          </button>
          <div
            className="pp-onboarding__progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <div
              className="pp-onboarding__progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </header>

        <div
          key={stepKey}
          className={`pp-onboarding__body pp-onboarding__step pp-onboarding__step--${stepDirection}`}
        >
          <h1 className="pp-onboarding__title">{title}</h1>
          <p className="pp-onboarding__subtitle">{subtitle}</p>
          <div className="pp-onboarding__content">{children}</div>
        </div>

        <button
          type="button"
          className="pp-onboarding__next"
          onClick={onNext}
          disabled={!canContinue}
          aria-label="Next"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}

/**
 * Back chevron icon.
 * @returns The SVG.
 */
function ChevronLeft() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 18l-6-6 6-6"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Next chevron icon.
 * @returns The SVG.
 */
function ChevronRight() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="3.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default OnboardingShell;
