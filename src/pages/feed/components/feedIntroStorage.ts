const PENDING_KEY = 'padpal.feedIntro.pending';
const SEEN_PREFIX = 'padpal.feedIntro.seen.';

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

/** Remember that this account just finished signup and has not seen the feed intro. */
export function markFeedIntroPending(userId: string): void {
  const store = storage();
  if (!store || !userId) return;
  if (store.getItem(seenKey(userId))) return;
  store.setItem(PENDING_KEY, userId);
}

export function feedIntroPending(userId: string): boolean {
  const store = storage();
  if (!store || !userId) return false;
  if (store.getItem(seenKey(userId))) return false;
  return store.getItem(PENDING_KEY) === userId;
}

/** Hide the intro for this account on later visits. */
export function dismissFeedIntro(userId: string): void {
  const store = storage();
  if (!store || !userId) return;
  store.setItem(seenKey(userId), '1');
  if (store.getItem(PENDING_KEY) === userId) {
    store.removeItem(PENDING_KEY);
  }
}
