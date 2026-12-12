/**
 * @fileoverview Stops the iOS rubber-band above a card's top (KAN-195): a downward drag that starts
 * while the card is scrolled to the top would otherwise pull white space into view above the photo.
 * The feed's pull to refresh listens on its own container, so it still sees these drags.
 */

import { useEffect } from 'react';

/** Finger travel before deciding whether a drag is vertical. */
const AXIS_LOCK_PX = 6;

/**
 * Blocks the native downward overscroll on a scroller while it sits at its top.
 * @param scrollRef - The card's scroll container.
 */
export function useNoTopOverscroll(scrollRef: React.RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;

    let startX = 0;
    let startY = 0;
    let block: boolean | null = null;

    /**
     * Records where the drag began and whether the card is at its top.
     * @param event - Touch start.
     */
    const onTouchStart = (event: TouchEvent) => {
      startX = event.touches[0]?.clientX ?? 0;
      startY = event.touches[0]?.clientY ?? 0;
      block = el.scrollTop <= 0 ? null : false;
    };

    /**
     * Cancels the native scroll for a downward drag from the top.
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
      if (block && event.cancelable) event.preventDefault();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
    };
  }, [scrollRef]);
}
