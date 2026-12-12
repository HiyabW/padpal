/**
 * @fileoverview Per-account "show once" flags for feed hints, stored in localStorage
 * under `<prefix>.pending` and `<prefix>.seen.<userId>`.
 */

/**
 * localStorage, or null where the browser blocks it (private mode, disabled storage).
 * @returns The storage, or null.
 */
export function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * sessionStorage, or null where the browser blocks it.
 * @returns The storage, or null.
 */
export function safeSessionStorage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export type OnceHint = {
  /** Queue the hint for this account. No-op once they have dismissed it. */
  markPending: (userId: string) => void;
  /** Whether the hint is queued for this account and not yet dismissed. */
  isPending: (userId: string) => boolean;
  /** Hide the hint for this account on later visits. */
  dismiss: (userId: string) => void;
};

/**
 * Creates the pending/seen flag functions for one hint.
 * @param prefix - Storage key prefix, e.g. `padpal.feedIntro`.
 * @returns The hint's markPending, isPending and dismiss functions.
 */
export function createOnceHint(prefix: string): OnceHint {
  const pendingKey = `${prefix}.pending`;
  /**
   * Storage key marking the hint as seen for one account.
   * @param userId - Account id.
   * @returns The key.
   */
  const seenKey = (userId: string) => `${prefix}.seen.${userId}`;

  return {
    markPending(userId) {
      const store = safeLocalStorage();
      if (!store || !userId) return;
      if (store.getItem(seenKey(userId))) return;
      store.setItem(pendingKey, userId);
    },
    isPending(userId) {
      const store = safeLocalStorage();
      if (!store || !userId) return false;
      if (store.getItem(seenKey(userId))) return false;
      return store.getItem(pendingKey) === userId;
    },
    dismiss(userId) {
      const store = safeLocalStorage();
      if (!store || !userId) return;
      store.setItem(seenKey(userId), '1');
      if (store.getItem(pendingKey) === userId) {
        store.removeItem(pendingKey);
      }
    },
  };
}
