import type { SliderRangeAnswer } from '../../../types/survey';

export type RangeThumb = 'min' | 'max';

export function clampToBound(
  value: number,
  minBound: number,
  maxBound: number
): number {
  if (!Number.isFinite(value)) return minBound;
  return Math.min(maxBound, Math.max(minBound, Math.round(value)));
}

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

export function ratioFromValue(
  value: number,
  minBound: number,
  maxBound: number
): number {
  if (maxBound === minBound) return 0;
  return (clampToBound(value, minBound, maxBound) - minBound) / (maxBound - minBound);
}
