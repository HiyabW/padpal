import {
  armFeedCoachForReturn,
  dismissFeedCoach,
  feedCoachPending,
  feedCoachReturnArmed,
  markFeedCoachPending,
} from './feedCoachStorage';

describe('feed coach storage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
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

  test('arms the hint for the return from profile settings', () => {
    dismissFeedCoach('user-a');
    armFeedCoachForReturn('user-a');
    expect(feedCoachPending('user-a')).toBe(false);
    expect(feedCoachReturnArmed('user-a')).toBe(true);
    expect(feedCoachReturnArmed('user-b')).toBe(false);
    dismissFeedCoach('user-a');
    expect(feedCoachReturnArmed('user-a')).toBe(false);
  });
});
