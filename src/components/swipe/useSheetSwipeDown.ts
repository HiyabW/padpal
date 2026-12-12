import { useEffect, useRef } from 'react';

const LOCK_PX = 8;
const COMMIT_RATIO = 0.25;
const FLICK_PX_PER_MS = 0.5;
const FLICK_MIN_PX = 40;
const SETTLE_MS = 260;
/** Longer than the sheet's own close transition so its off-screen class has landed. */
const RELEASE_STYLES_MS = 420;
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
/** Controls that own vertical or free-form drags. */
const OWN_DRAG_SELECTOR =
  '.maplibregl-map, .pp-neighborhood__map, .MuiSlider-root, input[type="range"]';

export type SheetSwipeDownOptions = {
  enabled: boolean;
  onClose: () => void;
  sheetRef: React.RefObject<HTMLElement | null>;
};

function releaseStyles(el: HTMLElement) {
  el.style.transform = '';
  el.style.transition = '';
  el.style.willChange = '';
}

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
      sheet.style.transition = `transform ${SETTLE_MS}ms ${EASE}`;
      sheet.style.transform = commit ? 'translate3d(0, 100%, 0)' : 'translate3d(0, 0, 0)';
      if (commit) {
        // Fade the backdrop with the slide instead of after it.
        onCloseRef.current();
        window.setTimeout(() => releaseStyles(sheet), RELEASE_STYLES_MS);
        return;
      }
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        releaseStyles(sheet);
      }, SETTLE_MS);
    };

    const onEnd = () => finish(false);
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
        releaseStyles(sheet);
      }
    };
  }, [enabled, sheetRef]);
}
