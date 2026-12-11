import {
  clampToBound,
  moveRangeThumb,
  normalizeRange,
  valueFromRatio,
} from './rangeStepHelpers';

describe('rangeStepHelpers', () => {
  test('clampToBound keeps values inside [minBound, maxBound]', () => {
    expect(clampToBound(10, 18, 60)).toBe(18);
    expect(clampToBound(70, 18, 60)).toBe(60);
    expect(clampToBound(25.6, 18, 60)).toBe(26);
  });

  test('normalizeRange clamps and prevents min > max', () => {
    expect(normalizeRange({ min: 10, max: 70 }, 18, 60)).toEqual({
      min: 18,
      max: 60,
    });
    expect(normalizeRange({ min: 40, max: 30 }, 18, 60)).toEqual({
      min: 30,
      max: 30,
    });
  });

  test('valueFromRatio maps 0..1 onto integer bounds', () => {
    expect(valueFromRatio(0, 18, 60)).toBe(18);
    expect(valueFromRatio(1, 18, 60)).toBe(60);
    expect(valueFromRatio(0.5, 18, 60)).toBe(39);
  });

  test('moveRangeThumb never lets thumbs cross', () => {
    expect(
      moveRangeThumb('min', 50, { min: 20, max: 40 }, 18, 60)
    ).toEqual({ min: 40, max: 40 });
    expect(
      moveRangeThumb('max', 10, { min: 20, max: 40 }, 18, 60)
    ).toEqual({ min: 20, max: 20 });
    expect(
      moveRangeThumb('min', 22, { min: 20, max: 40 }, 18, 60)
    ).toEqual({ min: 22, max: 40 });
  });

  test('moveRangeThumb slides coincident thumbs instead of sticking', () => {
    expect(
      moveRangeThumb('max', 55, { min: 60, max: 60 }, 18, 60)
    ).toEqual({ min: 55, max: 55 });
    expect(
      moveRangeThumb('min', 25, { min: 20, max: 20 }, 18, 60)
    ).toEqual({ min: 25, max: 25 });
  });
});
