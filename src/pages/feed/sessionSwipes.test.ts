/**
 * @fileoverview Unit tests for the per-account record of cards swiped this session (KAN-195).
 */

import { clearSessionSwipes, markSwiped, withoutSwiped } from './sessionSwipes';
import type { FeedUsersMap } from '../../types/feed';

const users: FeedUsersMap = {
  'a@x.co': { email: 'a@x.co' },
  'b@x.co': { email: 'b@x.co' },
};

describe('sessionSwipes', () => {
  beforeEach(() => clearSessionSwipes());

  test('returns the same map when nothing was swiped', () => {
    expect(withoutSwiped('u1', users)).toBe(users);
  });

  test('drops cards the account swiped', () => {
    markSwiped('u1', ['a@x.co']);
    expect(Object.keys(withoutSwiped('u1', users))).toEqual(['b@x.co']);
  });

  test('keeps swipes separate per account', () => {
    markSwiped('u1', ['a@x.co']);
    expect(withoutSwiped('u2', users)).toBe(users);
  });

  test('ignores an empty swipe list or a missing account', () => {
    markSwiped('', ['a@x.co']);
    markSwiped('u1', []);
    expect(withoutSwiped('u1', users)).toBe(users);
  });
});
