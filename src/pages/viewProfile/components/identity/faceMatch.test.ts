import { FACE_MATCH_MAX_DISTANCE, faceCheckFromDetections } from './faceMatch';

describe('faceCheckFromDetections', () => {
  test('matches when both photos have a face under the cutoff', () => {
    expect(faceCheckFromDetections(1, 1, FACE_MATCH_MAX_DISTANCE - 0.01)).toBe(
      'match'
    );
  });

  test('rejects a face pair at or above the cutoff', () => {
    expect(faceCheckFromDetections(1, 1, FACE_MATCH_MAX_DISTANCE)).toBe('mismatch');
    expect(faceCheckFromDetections(1, 2, 0.9)).toBe('mismatch');
  });

  test('asks for a retake when either photo has no face', () => {
    expect(faceCheckFromDetections(0, 1, 0.2)).toBe('no-face');
    expect(faceCheckFromDetections(1, 0, 0.2)).toBe('no-face');
    expect(faceCheckFromDetections(1, 1, null)).toBe('no-face');
    expect(faceCheckFromDetections(1, 1, Number.NaN)).toBe('no-face');
  });
});
