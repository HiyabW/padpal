/**
 * @fileoverview Pull to refresh for the feed (KAN-195): a downward drag that starts while the
 * front card is scrolled to its top pulls the stack down; letting go past the threshold refreshes.
 * Horizontal drags stay with the card swipe and drags inside a scrolled card stay native.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

/** Pull distance, after resistance, that triggers a refresh on release. */
export const PULL_THRESHOLD_PX = 64;
/** Furthest the stack follows the finger. */
export const PULL_MAX_PX = 96;
/** Finger travel before the gesture picks an axis. */
const AXIS_LOCK_PX = 8;
/** Finger travel per pixel of stack travel. */
const RESISTANCE = 0.5;
/** Shortest time the spinner shows, so a fast response doesn't flash. */
const MIN_SPIN_MS = 450;
/** Card scroller whose scroll position decides whether a pull may start. */
const CARD_SCROLL_SELECTOR = '.userFeedCardScroll';

export type PullToRefreshState = {
  /** Current pull distance in pixels (0 when idle). */
  distance: number;
  /** True while the refresh request runs. */
  refreshing: boolean;
};

/**
 * Damped pull distance for a finger drag.
 * @param dy - Downward finger travel in pixels.
 * @returns Distance the stack moves, capped at {@link PULL_MAX_PX}.
 */
export function pullDistance(dy: number): number {
  return Math.max(0, Math.min(PULL_MAX_PX, dy * RESISTANCE));
}

/**
 * Whether a touch may start a pull: no card scroller under it, or that scroller is at its top.
 * @param target - Element the touch started on.
 * @returns True when the card is scrolled to the top.
 */
function startsAtTop(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  const scroller = target.closest(CARD_SCROLL_SELECTOR);
  return !scroller || scroller.scrollTop <= 0;
}

/**
 * Attaches pull to refresh to a container.
 * @param params - Hook inputs.
 * @param params.containerRef - Element that receives the touches.
 * @param params.enabled - False while a sheet or overlay owns the screen.
 * @param params.onRefresh - Loads fresh data; the spinner shows until it settles.
 * @returns The live pull distance and whether a refresh is running.
 */
export function usePullToRefresh({
  containerRef,
  enabled,
  onRefresh,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
  enabled: boolean;
  onRefresh: () => Promise<unknown>;
}): PullToRefreshState {
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;
  const refreshingRef = useRef(false);

  const runRefresh = useCallback(async () => {
    refreshingRef.current = true;
    setRefreshing(true);
    setDistance(PULL_THRESHOLD_PX);
    const started = Date.now();
    try {
      await onRefreshRef.current();
    } catch (err) {
      console.error('[feed] pull to refresh failed:', err);
    }
    const wait = MIN_SPIN_MS - (Date.now() - started);
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    refreshingRef.current = false;
    setRefreshing(false);
    setDistance(0);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled) return undefined;

    let startX = 0;
    let startY = 0;
    let axis: 'pull' | 'other' | null = null;
    let current = 0;

    /**
     * Clears the gesture between touches.
     */
    const reset = () => {
      axis = null;
      current = 0;
    };

    /**
     * Records where the touch began, or rules the touch out when the card is scrolled down.
     * @param event - Touch start.
     */
    const onTouchStart = (event: TouchEvent) => {
      reset();
      if (refreshingRef.current || event.touches.length !== 1 || !startsAtTop(event.target)) {
        axis = 'other';
        return;
      }
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    };

    /**
     * Locks to a downward pull, then moves the stack with the finger.
     * @param event - Touch move.
     */
    const onTouchMove = (event: TouchEvent) => {
      if (axis === 'other') return;
      const dx = event.touches[0].clientX - startX;
      const dy = event.touches[0].clientY - startY;
      if (!axis) {
        if (Math.hypot(dx, dy) < AXIS_LOCK_PX) return;
        axis = dy > 0 && dy > Math.abs(dx) * 1.2 ? 'pull' : 'other';
        if (axis === 'other') return;
      }
      if (event.cancelable) event.preventDefault();
      current = pullDistance(dy);
      setDistance(current);
    };

    /**
     * Refreshes when released past the threshold, otherwise springs back.
     */
    const onTouchEnd = () => {
      if (axis === 'pull') {
        if (current >= PULL_THRESHOLD_PX) void runRefresh();
        else setDistance(0);
      }
      reset();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      if (!refreshingRef.current) setDistance(0);
    };
  }, [containerRef, enabled, runRefresh]);

  return { distance, refreshing };
}
