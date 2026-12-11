const PENDING_KEY = 'padpal.feedCoach.pending';
const SEEN_PREFIX = 'padpal.feedCoach.seen.';
const RETURN_KEY = 'padpal.feedCoach.onReturn';

function seenKey(userId: string): string {
  return `${SEEN_PREFIX}${userId}`;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Queue the swipe hint for this account. No-op once they have tapped Got it. */
export function markFeedCoachPending(userId: string): void {
  const store = storage();
  if (!store || !userId) return;
  if (store.getItem(seenKey(userId))) return;
  store.setItem(PENDING_KEY, userId);
}

export function feedCoachPending(userId: string): boolean {
  const store = storage();
  if (!store || !userId) return false;
  if (store.getItem(seenKey(userId))) return false;
  return store.getItem(PENDING_KEY) === userId;
}

/** Hide the swipe hint on later visits. */
export function dismissFeedCoach(userId: string): void {
  const store = storage();
  if (!store || !userId) return;
  store.setItem(seenKey(userId), '1');
  if (store.getItem(PENDING_KEY) === userId) {
    store.removeItem(PENDING_KEY);
  }
  clearFeedCoachReturn();
}

/**
 * Remember to show the swipe hint the next time this tab opens the feed.
 * Used after "Set this up" sends them to profile settings.
 */
export function armFeedCoachForReturn(userId: string): void {
  if (userId) markFeedCoachPending(userId);
  const store = session();
  if (!store) return;
  store.setItem(RETURN_KEY, userId || '1');
}

/** True after Set this up, until they tap Got it or the hint is dismissed. */
export function feedCoachReturnArmed(userId: string): boolean {
  const store = session();
  if (!store) return false;
  const armed = store.getItem(RETURN_KEY);
  if (!armed) return false;
  if (!userId) return armed === '1';
  return armed === userId || armed === '1';
}

export function clearFeedCoachReturn(): void {
  const store = session();
  if (!store) return;
  store.removeItem(RETURN_KEY);
}
