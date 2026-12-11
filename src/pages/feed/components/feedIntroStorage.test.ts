import {
  dismissFeedIntro,
  feedIntroPending,
  markFeedIntroPending,
} from './feedIntroStorage';

describe('feed intro storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('shows only for the account that just finished signup', () => {
    markFeedIntroPending('user-a');
    expect(feedIntroPending('user-a')).toBe(true);
    expect(feedIntroPending('user-b')).toBe(false);
  });

  test('stays hidden after it is dismissed', () => {
    markFeedIntroPending('user-a');
    dismissFeedIntro('user-a');
    markFeedIntroPending('user-a');
    expect(feedIntroPending('user-a')).toBe(false);
  });
});
