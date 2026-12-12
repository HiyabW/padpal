/**
 * @fileoverview iOS-style left-edge swipe back gesture for the native app.
 */

import { useEffect, useRef } from 'react';
import {
  FLICK_MIN_PX,
  FLICK_PX_PER_MS,
  RELEASE_STYLES_MS,
  SETTLE_EASE,
  SETTLE_MS,
  releaseDragStyles,
} from '../swipe/dragSettle';
import { nativePlatform } from '../../native/capacitor';

/** The iOS app has no browser chrome, so the edge-swipe back gesture is ours to provide. */
export const isIosApp = nativePlatform === 'ios';

const EDGE_PX = 48;
const LOCK_PX = 10;
const COMMIT_RATIO = 0.35;

export type EdgeSwipeBackOptions = {
  enabled: boolean;
  onBack: () => void;
  /** The element that follows the finger. */
  getTarget: () => HTMLElement | null;
  /** Transform for a drag distance; defaults to translating the target right. */
  translate?: (dx: number) => string;
};

/**
 * Default drag transform: moves the target right.
 * @param dx - Drag distance in px.
 * @returns The CSS transform.
 */
const defaultTranslate = (dx: number) => `translate3d(${dx}px, 0, 0)`;

/**
 * iOS-style back: a touch that starts at the left screen edge and moves right drags
 * `getTarget()` with the finger, then either commits (`onBack`) or snaps back.
 * @param options - enabled flag, onBack, getTarget and an optional translate.
 */
export function useEdgeSwipeBack({
  enabled,
  onBack,
  getTarget,
  translate = defaultTranslate,
}: EdgeSwipeBackOptions): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const getTargetRef = useRef(getTarget);
  getTargetRef.current = getTarget;
  const translateRef = useRef(translate);
  translateRef.current = translate;

  useEffect(() => {
    if (!enabled) return undefined;

    let tracking = false;
    let engaged = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;
    let target: HTMLElement | null = null;
    let commitTimer: number | null = null;

    /**
     * Starts tracking a single touch that begins at the left edge.
     * @param event - Touch start.
     * @returns Nothing.
     */
    const onStart = (event: TouchEvent) => {
      tracking = false;
      engaged = false;
      if (event.touches.length !== 1 || commitTimer != null) return;
      const touch = event.touches[0];
      if (touch.clientX > EDGE_PX) return;
      target = getTargetRef.current();
      if (!target) return;
      tracking = true;
      startX = lastX = touch.clientX;
      startY = touch.clientY;
      lastT = event.timeStamp;
      velocity = 0;
    };

    /**
     * Locks to a rightward drag, then moves the target with the finger and tracks velocity.
     * @param event - Touch move.
     * @returns Nothing.
     */
    const onMove = (event: TouchEvent) => {
      if (!tracking || !target) return;
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (!engaged) {
        if (Math.abs(dx) < LOCK_PX && Math.abs(dy) < LOCK_PX) return;
        if (dx <= 0 || Math.abs(dy) > dx) {
          tracking = false;
          return;
        }
        engaged = true;
        target.style.transition = 'none';
        target.style.willChange = 'transform';
      }
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
      const dt = event.timeStamp - lastT;
      if (dt > 0) velocity = (touch.clientX - lastX) / dt;
      lastX = touch.clientX;
      lastT = event.timeStamp;
      target.style.transform = translateRef.current(Math.max(0, dx));
    };

    /**
     * Commits or snaps back on release, then calls onBack after the slide-out.
     * @param event - Touch end or cancel.
     * @param cancelled - Whether the system cancelled the touch.
     * @returns Nothing.
     */
    const finish = (event: TouchEvent, cancelled: boolean) => {
      if (!tracking) return;
      tracking = false;
      if (!engaged || !target) return;
      engaged = false;
      event.stopPropagation();
      const el = target;
      const width = window.innerWidth;
      const dx = lastX - startX;
      const commit =
        !cancelled &&
        (dx > width * COMMIT_RATIO ||
          (velocity > FLICK_PX_PER_MS && dx > FLICK_MIN_PX));
      el.style.transition = `transform ${SETTLE_MS}ms ${SETTLE_EASE}`;
      el.style.transform = translateRef.current(commit ? width : 0);
      commitTimer = window.setTimeout(() => {
        commitTimer = null;
        if (!commit) {
          releaseDragStyles(el);
          return;
        }
        onBackRef.current();
        // Not tied to this effect: onBack usually disables the hook before this fires.
        window.setTimeout(() => releaseDragStyles(el), RELEASE_STYLES_MS);
      }, SETTLE_MS);
    };

    /**
     * Finishes the drag on touch end.
     * @param event - Touch end.
     * @returns Nothing.
     */
    const onEnd = (event: TouchEvent) => finish(event, false);
    /**
     * Snaps back when the touch is cancelled.
     * @param event - Touch cancel.
     * @returns Nothing.
     */
    const onCancel = (event: TouchEvent) => finish(event, true);

    window.addEventListener('touchstart', onStart, { capture: true, passive: true });
    window.addEventListener('touchmove', onMove, { capture: true, passive: false });
    window.addEventListener('touchend', onEnd, { capture: true });
    window.addEventListener('touchcancel', onCancel, { capture: true });
    return () => {
      window.removeEventListener('touchstart', onStart, { capture: true });
      window.removeEventListener('touchmove', onMove, { capture: true });
      window.removeEventListener('touchend', onEnd, { capture: true });
      window.removeEventListener('touchcancel', onCancel, { capture: true });
      if (commitTimer != null) {
        window.clearTimeout(commitTimer);
        commitTimer = null;
      }
      if (target) releaseDragStyles(target);
    };
  }, [enabled]);
}
