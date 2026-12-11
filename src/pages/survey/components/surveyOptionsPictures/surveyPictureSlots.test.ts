import { planSurveyUploads } from './surveyPictureSlots';

describe('planSurveyUploads', () => {
  test('fills empty slots from the clicked index up to three files', () => {
    expect(planSurveyUploads([null, null, null], 0, 4)).toEqual([0, 1, 2]);
  });

  test('only fills remaining empty slots', () => {
    expect(
      planSurveyUploads(['https://cdn.example/a.jpg', null, null], 1, 3)
    ).toEqual([1, 2]);
  });

  test('wraps to earlier empty slots when starting later', () => {
    expect(planSurveyUploads([null, 'https://cdn.example/b.jpg', null], 2, 2)).toEqual([
      2, 0,
    ]);
  });
});
