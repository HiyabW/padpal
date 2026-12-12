import { useEffect, useRef } from 'react';
import { nativePlatform } from '../../native/capacitor';

/** The iOS app has no browser chrome, so the edge-swipe back gesture is ours to provide. */
export const isIosApp = nativePlatform === 'ios';

const EDGE_PX = 24;
const LOCK_PX = 10;
const COMMIT_RATIO = 0.35;
const FLICK_PX_PER_MS = 0.5;
const FLICK_MIN_PX = 40;
const SETTLE_MS = 260;
/** Longer than the sheet/stage transitions so the component's own off-screen state has landed. */
const RELEASE_STYLES_MS = 420;
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

export type EdgeSwipeBackOptions = {
  enabled: boolean;
  onBack: () => void;
  /** The element that follows the finger. */
  getTarget: () => HTMLElement | null;
  /** Transform for a drag distance; defaults to translating the target right. */
  translate?: (dx: number) => string;
};

const defaultTranslate = (dx: number) => `translate3d(${dx}px, 0, 0)`;

function releaseStyles(el: HTMLElement) {
  el.style.transform = '';
  el.style.transition = '';
  el.style.willChange = '';
}

/**
 * iOS-style back: a touch that starts at the left screen edge and moves right
 * drags `getTarget()` with the finger, then either commits (`onBack`) or snaps back.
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
      el.style.transition = `transform ${SETTLE_MS}ms ${EASE}`;
      el.style.transform = translateRef.current(commit ? width : 0);
      commitTimer = window.setTimeout(() => {
        commitTimer = null;
        if (!commit) {
          releaseStyles(el);
          return;
        }
        onBackRef.current();
        // Not tied to this effect: onBack usually disables the hook before this fires.
        window.setTimeout(() => releaseStyles(el), RELEASE_STYLES_MS);
      }, SETTLE_MS);
    };

    const onEnd = (event: TouchEvent) => finish(event, false);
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
      if (target) releaseStyles(target);
    };
  }, [enabled]);
}
