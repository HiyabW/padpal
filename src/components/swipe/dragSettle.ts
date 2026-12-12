/**
 * @fileoverview Shared timing and cleanup for the iOS-style drag gestures
 * (edge swipe back and sheet swipe down).
 */

/** Release speed (px per ms) that counts as a flick. */
export const FLICK_PX_PER_MS = 0.5;
/** A flick must also travel at least this far to commit. */
export const FLICK_MIN_PX = 40;
/** Duration of the snap-back or slide-out after release. */
export const SETTLE_MS = 260;
/** Longer than the sheet/stage transitions so the component's own off-screen state has landed. */
export const RELEASE_STYLES_MS = 420;
/** Easing for the settle animation. */
export const SETTLE_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

/**
 * Clears the inline drag styles so the element's own CSS takes over again.
 * @param el - Element that was being dragged.
 */
export function releaseDragStyles(el: HTMLElement): void {
  el.style.transform = '';
  el.style.transition = '';
  el.style.willChange = '';
}
