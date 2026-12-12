/**
 * @fileoverview Swipe-down-to-dismiss gesture for bottom sheets.
 */

import { useEffect, useRef } from 'react';
import {
  FLICK_MIN_PX,
  FLICK_PX_PER_MS,
  RELEASE_STYLES_MS,
  SETTLE_EASE,
  SETTLE_MS,
  releaseDragStyles,
} from './dragSettle';

const LOCK_PX = 8;
const COMMIT_RATIO = 0.25;
/** Controls that own vertical or free-form drags. */
const OWN_DRAG_SELECTOR =
  '.maplibregl-map, .pp-neighborhood__map, .MuiSlider-root, input[type="range"]';

export type SheetSwipeDownOptions = {
  enabled: boolean;
  onClose: () => void;
  sheetRef: React.RefObject<HTMLElement | null>;
};

/**
 * Whether the touch started inside a list that is scrolled away from its top.
 * @param from - Touched element.
 * @param sheet - Sheet element (where the search stops).
 * @returns True when an ancestor below the sheet is scrolled.
 */
function scrolledAncestor(from: Element | null, sheet: HTMLElement): boolean {
  let node: Element | null = from;
  while (node && node !== sheet) {
    if (node instanceof HTMLElement && node.scrollTop > 0) return true;
    node = node.parentElement;
  }
  return false;
}

/**
 * iOS-style bottom sheet dismissal: dragging down moves the sheet with the
 * finger, then either closes it (`onClose`) or snaps back. Drags inside a
 * scrolled list scroll it instead, until it is back at the top.
 * @param options - enabled flag, onClose and the sheet ref.
 */
export function useSheetSwipeDown({ enabled, onClose, sheetRef }: SheetSwipeDownOptions): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!enabled || !sheet) return undefined;

    let tracking = false;
    let engaged = false;
    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let lastT = 0;
    let velocity = 0;
    let settleTimer: number | null = null;

    /**
     * Starts tracking a single touch unless it began on a map, slider or scrolled list.
     * @param event - Touch start.
     * @returns Nothing.
     */
    const onStart = (event: TouchEvent) => {
      tracking = false;
      engaged = false;
      if (event.touches.length !== 1 || settleTimer != null) return;
      const target = event.target as Element | null;
      if (target?.closest(OWN_DRAG_SELECTOR)) return;
      if (scrolledAncestor(target, sheet)) return;
      const touch = event.touches[0];
      tracking = true;
      startX = touch.clientX;
      startY = lastY = touch.clientY;
      lastT = event.timeStamp;
      velocity = 0;
    };

    /**
     * Locks to a downward drag, then moves the sheet with the finger and tracks velocity.
     * @param event - Touch move.
     * @returns Nothing.
     */
    const onMove = (event: TouchEvent) => {
      if (!tracking) return;
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (!engaged) {
        if (Math.abs(dx) < LOCK_PX && Math.abs(dy) < LOCK_PX) return;
        if (dy <= 0 || Math.abs(dx) > dy) {
          tracking = false;
          return;
        }
        engaged = true;
        sheet.style.transition = 'none';
        sheet.style.willChange = 'transform';
      }
      if (event.cancelable) event.preventDefault();
      const dt = event.timeStamp - lastT;
      if (dt > 0) velocity = (touch.clientY - lastY) / dt;
      lastY = touch.clientY;
      lastT = event.timeStamp;
      sheet.style.transform = `translate3d(0, ${Math.max(0, dy)}px, 0)`;
    };

    /**
     * Closes the sheet or snaps it back on release.
     * @param cancelled - Whether the system cancelled the touch.
     * @returns Nothing.
     */
    const finish = (cancelled: boolean) => {
      if (!tracking) return;
      tracking = false;
      if (!engaged) return;
      engaged = false;
      const dy = lastY - startY;
      const commit =
        !cancelled &&
        (dy > sheet.offsetHeight * COMMIT_RATIO ||
          (velocity > FLICK_PX_PER_MS && dy > FLICK_MIN_PX));
      sheet.style.transition = `transform ${SETTLE_MS}ms ${SETTLE_EASE}`;
      sheet.style.transform = commit ? 'translate3d(0, 100%, 0)' : 'translate3d(0, 0, 0)';
      if (commit) {
        // Fade the backdrop with the slide instead of after it.
        onCloseRef.current();
        window.setTimeout(() => releaseDragStyles(sheet), RELEASE_STYLES_MS);
        return;
      }
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        releaseDragStyles(sheet);
      }, SETTLE_MS);
    };

    /**
     * Finishes the drag on touch end.
     * @returns Nothing.
     */
    const onEnd = () => finish(false);
    /**
     * Snaps back when the touch is cancelled.
     * @returns Nothing.
     */
    const onCancel = () => finish(true);

    sheet.addEventListener('touchstart', onStart, { passive: true });
    sheet.addEventListener('touchmove', onMove, { passive: false });
    sheet.addEventListener('touchend', onEnd);
    sheet.addEventListener('touchcancel', onCancel);
    return () => {
      sheet.removeEventListener('touchstart', onStart);
      sheet.removeEventListener('touchmove', onMove);
      sheet.removeEventListener('touchend', onEnd);
      sheet.removeEventListener('touchcancel', onCancel);
      if (settleTimer != null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
        releaseDragStyles(sheet);
      }
    };
  }, [enabled, sheetRef]);
}
