/**
 * @fileoverview Pure math for the range slider: clamping, ratio conversion and thumb moves.
 */

import type { SliderRangeAnswer } from '../../../types/survey';

export type RangeThumb = 'min' | 'max';

/**
 * Rounds and clamps a value into the bounds.
 * @param value - Value.
 * @param minBound - Lower bound.
 * @param maxBound - Upper bound.
 * @returns The clamped value (minBound for non-numbers).
 */
export function clampToBound(
  value: number,
  minBound: number,
  maxBound: number
): number {
  if (!Number.isFinite(value)) return minBound;
  return Math.min(maxBound, Math.max(minBound, Math.round(value)));
}

/**
 * Clamps both ends and swaps them if reversed.
 * @param range - Range.
 * @param minBound - Lower bound.
 * @param maxBound - Upper bound.
 * @returns A valid range.
 */
export function normalizeRange(
  range: SliderRangeAnswer,
  minBound: number,
  maxBound: number
): SliderRangeAnswer {
  const min = clampToBound(range.min, minBound, maxBound);
  const max = clampToBound(range.max, minBound, maxBound);
  if (min <= max) return { min, max };
  return { min: max, max };
}

/**
 * Value at a position along the rail.
 * @param ratio - Position from 0 to 1.
 * @param minBound - Lower bound.
 * @param maxBound - Upper bound.
 * @returns The value.
 */
export function valueFromRatio(
  ratio: number,
  minBound: number,
  maxBound: number
): number {
  const clampedRatio = Math.min(1, Math.max(0, ratio));
  return clampToBound(
    minBound + clampedRatio * (maxBound - minBound),
    minBound,
    maxBound
  );
}

/**
 * Moves one thumb without crossing the other. When thumbs coincide, dragging
 * past the shared value slides the pair so the control never feels stuck.
 * @param thumb - Which thumb.
 * @param nextValue - Target value.
 * @param range - Current range.
 * @param minBound - Lower bound.
 * @param maxBound - Upper bound.
 * @returns The new range.
 */
export function moveRangeThumb(
  thumb: RangeThumb,
  nextValue: number,
  range: SliderRangeAnswer,
  minBound: number,
  maxBound: number
): SliderRangeAnswer {
  const next = clampToBound(nextValue, minBound, maxBound);
  // When thumbs coincide, dragging past the shared value slides the pair
  // so the control never feels stuck at an edge.
  if (range.min === range.max) {
    if (thumb === 'max' && next < range.max) {
      return { min: next, max: next };
    }
    if (thumb === 'min' && next > range.min) {
      return { min: next, max: next };
    }
  }
  if (thumb === 'min') {
    return { min: Math.min(next, range.max), max: range.max };
  }
  return { min: range.min, max: Math.max(next, range.min) };
}

/**
 * Readout such as "$800–$2500" or "18–35".
 * @param range - Range.
 * @param suffix - "$" for money, any other unit suffix, or none.
 * @returns The readout.
 */
export function formatRangeReadout(
  range: SliderRangeAnswer,
  suffix = ''
): string {
  if (suffix === '$') {
    return `$${range.min}–$${range.max}`;
  }
  if (suffix) {
    return `${range.min}${suffix}–${range.max}${suffix}`;
  }
  return `${range.min}–${range.max}`;
}

/**
 * Position of a value along the rail.
 * @param value - Value.
 * @param minBound - Lower bound.
 * @param maxBound - Upper bound.
 * @returns 0 to 1.
 */
export function ratioFromValue(
  value: number,
  minBound: number,
  maxBound: number
): number {
  if (maxBound === minBound) return 0;
  return (clampToBound(value, minBound, maxBound) - minBound) / (maxBound - minBound);
}
