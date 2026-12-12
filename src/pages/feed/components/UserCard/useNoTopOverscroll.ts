/**
 * @fileoverview Card top overscroll (KAN-195, KAN-201). The native iOS rubber-band above a card's
 * top would pull white space into view above the photo, so it is blocked. In its place the whole
 * card stretches down and springs back: under the finger on profiles (the feed's pull to refresh
 * moves its stack itself), and as a small bounce when a fast flick hits the top.
 */

import { useEffect } from 'react';

/** Finger travel before deciding whether a drag is vertical. */
const AXIS_LOCK_PX = 6;
/** Card travel per pixel of finger travel while stretching. */
const DRAG_RESISTANCE = 0.35;
/** Furthest the card stretches under the finger. */
export const MAX_STRETCH_PX = 72;
/** Upward scroll speed, in px/ms, that makes hitting the top bounce. */
export const FLICK_MIN_SPEED = 0.6;
/** Bounce depth per px/ms of flick speed. */
const BOUNCE_PER_SPEED = 12;
/** Deepest flick bounce. */
export const MAX_BOUNCE_PX = 28;
/** Spring-back time. */
const SPRING_MS = 460;
/** Ease-out with a slight overshoot, so the card settles like a spring. */
export const SPRING_EASING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
/** Element that moves: the whole card, so its rounded edge moves with the photo. */
const CARD_SELECTOR = '.userFeedCardDiv';

/**
 * Card travel for a downward finger drag.
 * @param dy - Finger travel in pixels.
 * @returns Damped distance, capped at {@link MAX_STRETCH_PX}.
 */
export function stretchDistance(dy: number): number {
  return Math.max(0, Math.min(MAX_STRETCH_PX, dy * DRAG_RESISTANCE));
}

/**
 * Bounce depth for a flick that reaches the top.
 * @param speed - Upward scroll speed in px/ms just before the top.
 * @returns Depth in pixels, or 0 when the flick was too slow.
 */
export function bounceDistance(speed: number): number {
  if (speed < FLICK_MIN_SPEED) return 0;
  return Math.min(MAX_BOUNCE_PX, speed * BOUNCE_PER_SPEED);
}

/**
 * Whether the person asked for less motion.
 * @returns True under prefers-reduced-motion.
 */
function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Blocks the native top overscroll on a card scroller and springs the card instead.
 * @param scrollRef - The card's scroll container.
 * @param options - Behavior switches.
 * @param options.dragStretch - Stretch the card under the finger (off on the feed, whose pull to
 * refresh moves the stack).
 */
export function useNoTopOverscroll(
  scrollRef: React.RefObject<HTMLElement | null>,
  { dragStretch = false }: { dragStretch?: boolean } = {}
): void {
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const card = el.closest<HTMLElement>(CARD_SELECTOR);
    const motionOk = Boolean(card) && !prefersReducedMotion();

    let startX = 0;
    let startY = 0;
    let block: boolean | null = null;
    let stretched = false;
    let touching = false;
    let lastTop = el.scrollTop;
    let lastTime = performance.now();
    let speed = 0;

    /**
     * Moves the card down without any transition.
     * @param px - Distance in pixels.
     */
    const setStretch = (px: number) => {
      if (!card) return;
      card.style.transition = 'none';
      card.style.translate = px > 0 ? `0 ${px}px` : '';
    };

    /**
     * Springs a stretched card back to rest.
     */
    const springBack = () => {
      if (!card) return;
      card.style.transition = `translate ${SPRING_MS}ms ${SPRING_EASING}`;
      card.style.translate = '';
      window.setTimeout(() => {
        card.style.transition = '';
      }, SPRING_MS);
    };

    /**
     * Dips the card down and springs it back, as if the scroll ran into a soft stop.
     * @param px - Bounce depth.
     */
    const bounce = (px: number) => {
      if (!card || typeof card.animate !== 'function') return;
      card.animate(
        [{ translate: '0 0' }, { translate: `0 ${px}px`, offset: 0.3 }, { translate: '0 0' }],
        { duration: SPRING_MS, easing: 'ease-out' }
      );
    };

    /**
     * Records where the drag began and whether the card is at its top.
     * @param event - Touch start.
     */
    const onTouchStart = (event: TouchEvent) => {
      touching = true;
      startX = event.touches[0]?.clientX ?? 0;
      startY = event.touches[0]?.clientY ?? 0;
      block = el.scrollTop <= 0 ? null : false;
    };

    /**
     * Cancels the native scroll for a downward drag from the top and stretches the card instead.
     * @param event - Touch move.
     */
    const onTouchMove = (event: TouchEvent) => {
      if (block === false) return;
      const dx = (event.touches[0]?.clientX ?? 0) - startX;
      const dy = (event.touches[0]?.clientY ?? 0) - startY;
      if (block === null) {
        if (Math.hypot(dx, dy) < AXIS_LOCK_PX) return;
        block = dy > 0 && dy > Math.abs(dx);
      }
      if (!block) return;
      if (event.cancelable) event.preventDefault();
      if (dragStretch && motionOk) {
        stretched = true;
        setStretch(stretchDistance(dy));
      }
    };

    /**
     * Releases the finger: springs a stretched card back.
     */
    const onTouchEnd = () => {
      touching = false;
      if (stretched) springBack();
      stretched = false;
      block = null;
    };

    /**
     * Tracks upward scroll speed and bounces when a flick reaches the top.
     */
    const onScroll = () => {
      const now = performance.now();
      const top = el.scrollTop;
      const dt = Math.max(1, now - lastTime);
      speed = (lastTop - top) / dt;
      if (top <= 0 && lastTop > 0 && !touching && motionOk) {
        const depth = bounceDistance(speed);
        if (depth > 0) bounce(depth);
      }
      lastTop = top;
      lastTime = now;
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('scroll', onScroll);
      if (card) {
        card.style.translate = '';
        card.style.transition = '';
      }
    };
  }, [scrollRef, dragStretch]);
}
