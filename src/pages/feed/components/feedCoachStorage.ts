/**
 * @fileoverview Whether to show the one-time swipe hint, including re-showing it when the
 * user comes back from profile settings after tapping "Set this up".
 */
import { createOnceHint, safeLocalStorage, safeSessionStorage } from './onceHintStorage';

const RETURN_KEY = 'padpal.feedCoach.onReturn';

const feedCoach = createOnceHint('padpal.feedCoach');

/** Queue the swipe hint for this account. No-op once they have tapped Got it. */
export const markFeedCoachPending = feedCoach.markPending;
/** Whether this account should see the swipe hint. */
export const feedCoachPending = feedCoach.isPending;

/**
 * Hide the swipe hint on later visits.
 * @param userId - Signed-in user's id.
 */
export function dismissFeedCoach(userId: string): void {
  if (!userId || !safeLocalStorage()) return;
  feedCoach.dismiss(userId);
  clearFeedCoachReturn();
}

/**
 * Remember to show the swipe hint the next time this tab opens the feed.
 * Used after "Set this up" sends them to profile settings.
 * @param userId - Signed-in user's id.
 */
export function armFeedCoachForReturn(userId: string): void {
  if (userId) markFeedCoachPending(userId);
  const store = safeSessionStorage();
  if (!store) return;
  store.setItem(RETURN_KEY, userId || '1');
}

/**
 * True after Set this up, until they tap Got it or the hint is dismissed.
 * @param userId - Signed-in user's id.
 * @returns Whether the hint should show on return to the feed.
 */
export function feedCoachReturnArmed(userId: string): boolean {
  const store = safeSessionStorage();
  if (!store) return false;
  const armed = store.getItem(RETURN_KEY);
  if (!armed) return false;
  if (!userId) return armed === '1';
  return armed === userId || armed === '1';
}

/** Forget the return-to-feed hint for this tab. */
export function clearFeedCoachReturn(): void {
  safeSessionStorage()?.removeItem(RETURN_KEY);
}
