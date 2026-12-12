/**
 * @fileoverview Cards swiped this session, per account (KAN-195). A background or pull-to-refresh
 * refetch can land before the server has saved a swipe, so these are filtered out of the stack.
 */

import type { FeedUsersMap } from '../../types/feed';

const swipedByUser = new Map<string, Set<string>>();

/**
 * Records swiped cards.
 * @param userId - Signed-in user's id.
 * @param emails - Emails of the swiped candidates.
 */
export function markSwiped(userId: string, emails: string[]): void {
  if (!userId || emails.length === 0) return;
  const set = swipedByUser.get(userId) ?? new Set<string>();
  emails.forEach((email) => set.add(email));
  swipedByUser.set(userId, set);
}

/**
 * Drops candidates swiped this session.
 * @param userId - Signed-in user's id.
 * @param users - Feed users keyed by email.
 * @returns The same map when nothing was swiped, otherwise a filtered copy.
 */
export function withoutSwiped(userId: string, users: FeedUsersMap): FeedUsersMap {
  const swiped = swipedByUser.get(userId);
  if (!swiped || swiped.size === 0) return users;
  const entries = Object.entries(users).filter(([email]) => !swiped.has(email));
  return entries.length === Object.keys(users).length ? users : Object.fromEntries(entries);
}

/**
 * Forgets every recorded swipe.
 */
export function clearSessionSwipes(): void {
  swipedByUser.clear();
}
