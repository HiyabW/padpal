import {
  dismissFeedCoach,
  feedCoachPending,
  markFeedCoachPending,
} from './feedCoachStorage';

describe('feed coach storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('queues the hint only for the account that just left the intro', () => {
    markFeedCoachPending('user-a');
    expect(feedCoachPending('user-a')).toBe(true);
    expect(feedCoachPending('user-b')).toBe(false);
  });

  test('stays hidden after Got it', () => {
    markFeedCoachPending('user-a');
    dismissFeedCoach('user-a');
    markFeedCoachPending('user-a');
    expect(feedCoachPending('user-a')).toBe(false);
  });
});
