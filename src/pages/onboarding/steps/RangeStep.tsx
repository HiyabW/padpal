/**
 * @fileoverview Two-thumb range slider step (age and budget) with pointer and keyboard control.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { SliderRangeAnswer } from '../../../types/survey';
import {
  formatRangeReadout,
  moveRangeThumb,
  normalizeRange,
  ratioFromValue,
  valueFromRatio,
  type RangeThumb,
} from './rangeStepHelpers';
import './steps.css';

export type RangeStepProps = {
  value: SliderRangeAnswer;
  onChange: (value: SliderRangeAnswer) => void;
  minBound: number;
  maxBound: number;
  minLabel: string;
  maxLabel: string;
  suffix?: string;
};

/**
 * Range slider between bounds.
 * @param props - Range value, bounds, bound labels, suffix and onChange.
 * @returns The step body.
 */
function RangeStep({
  value,
  onChange,
  minBound,
  maxBound,
  minLabel,
  maxLabel,
  suffix = '',
}: RangeStepProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const activeThumbRef = useRef<RangeThumb | null>(null);
  const rangeRef = useRef(value);
  const [activeThumb, setActiveThumb] = useState<RangeThumb | null>(null);

  const range = normalizeRange(value, minBound, maxBound);
  rangeRef.current = range;

  const minRatio = ratioFromValue(range.min, minBound, maxBound);
  const maxRatio = ratioFromValue(range.max, minBound, maxBound);

  const updateFromClientX = useCallback(
    (clientX: number, thumb: RangeThumb) => {
      const rail = railRef.current;
      if (!rail) return;
      const rect = rail.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = (clientX - rect.left) / rect.width;
      const nextValue = valueFromRatio(ratio, minBound, maxBound);
      onChange(
        moveRangeThumb(thumb, nextValue, rangeRef.current, minBound, maxBound)
      );
    },
    [maxBound, minBound, onChange]
  );

  const endDrag = useCallback(() => {
    activeThumbRef.current = null;
    setActiveThumb(null);
  }, []);

  useEffect(() => {
    /**
     * Moves the active thumb with the pointer.
     * @param event - Pointer move.
     */
    const onPointerMove = (event: PointerEvent) => {
      const thumb = activeThumbRef.current;
      if (!thumb) return;
      event.preventDefault();
      updateFromClientX(event.clientX, thumb);
    };

    /**
     * Ends the drag.
     */
    const onPointerUp = () => {
      if (!activeThumbRef.current) return;
      endDrag();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [endDrag, updateFromClientX]);

  /**
   * Starts dragging a thumb.
   * @param thumb - Which thumb.
   * @returns Pointer-down handler.
   */
  const startDrag = (thumb: RangeThumb) => (event: React.PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    activeThumbRef.current = thumb;
    setActiveThumb(thumb);
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    updateFromClientX(event.clientX, thumb);
  };

  /**
   * Jumps the nearest thumb to a tap on the rail and starts dragging it.
   * @param event - Pointer down on the rail.
   */
  const handleRailPointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const target = event.target as HTMLElement;
    if (target.closest('.pp-range-slider__thumb')) return;

    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (event.clientX - rect.left) / rect.width;
    const nextValue = valueFromRatio(ratio, minBound, maxBound);
    const distMin = Math.abs(nextValue - range.min);
    const distMax = Math.abs(nextValue - range.max);
    const thumb: RangeThumb = distMin <= distMax ? 'min' : 'max';
    activeThumbRef.current = thumb;
    setActiveThumb(thumb);
    onChange(moveRangeThumb(thumb, nextValue, range, minBound, maxBound));
  };

  /**
   * Arrow keys, Home and End move a thumb.
   * @param thumb - Which thumb.
   * @returns Key-down handler.
   */
  const handleKeyDown =
    (thumb: RangeThumb) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
      let delta = 0;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') delta = 1;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') delta = -1;
      if (event.key === 'Home') {
        event.preventDefault();
        onChange(
          moveRangeThumb(
            thumb,
            thumb === 'min' ? minBound : range.min,
            range,
            minBound,
            maxBound
          )
        );
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        onChange(
          moveRangeThumb(
            thumb,
            thumb === 'max' ? maxBound : range.max,
            range,
            minBound,
            maxBound
          )
        );
        return;
      }
      if (!delta) return;
      event.preventDefault();
      const current = thumb === 'min' ? range.min : range.max;
      onChange(moveRangeThumb(thumb, current + delta, range, minBound, maxBound));
    };

  return (
    <div className="pp-onboarding-step pp-onboarding-step--range">
      <p className="pp-range-slider__readout" aria-live="polite">
        {formatRangeReadout(range, suffix)}
      </p>

      <div className="pp-range-slider">
        <div
          className="pp-range-slider__rail"
          ref={railRef}
          onPointerDown={handleRailPointerDown}
        >
          <div className="pp-range-slider__track" aria-hidden="true" />
          <div
            className="pp-range-slider__fill"
            aria-hidden="true"
            style={{
              left: `${minRatio * 100}%`,
              width: `${Math.max(0, maxRatio - minRatio) * 100}%`,
            }}
          />

          <button
            type="button"
            className={`pp-range-slider__thumb${
              activeThumb === 'min' ? ' pp-range-slider__thumb--active' : ''
            }`}
            style={{ left: `${minRatio * 100}%` }}
            role="slider"
            aria-label={minLabel}
            aria-valuemin={minBound}
            aria-valuemax={range.max}
            aria-valuenow={range.min}
            onPointerDown={startDrag('min')}
            onKeyDown={handleKeyDown('min')}
          />
          <button
            type="button"
            className={`pp-range-slider__thumb${
              activeThumb === 'max' ? ' pp-range-slider__thumb--active' : ''
            }`}
            style={{ left: `${maxRatio * 100}%` }}
            role="slider"
            aria-label={maxLabel}
            aria-valuemin={range.min}
            aria-valuemax={maxBound}
            aria-valuenow={range.max}
            onPointerDown={startDrag('max')}
            onKeyDown={handleKeyDown('max')}
          />
        </div>
      </div>

      <div className="pp-range-slider__bounds" aria-hidden="true">
        <span>
          {suffix === '$' ? `$${minBound}` : `${minBound}${suffix}`}
        </span>
        <span>
          {suffix === '$' ? `$${maxBound}` : `${maxBound}${suffix}`}
        </span>
      </div>
    </div>
  );
}

export default RangeStep;
