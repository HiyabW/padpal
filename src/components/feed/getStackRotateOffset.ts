/**
 * @fileoverview Stack depth and back-card tilt for the feed card stack.
 */

/** Max cards mounted in the stack (front + back peeks). */
export const VISIBLE_STACK_DEPTH = 3;

/**
 * Static rotation for back cards in the stack (desktop only): even itemIndex tilts left (-4deg),
 * odd tilts right (+4deg).
 * @param itemIndex - Card's index in the full item list.
 * @param isFront - Whether this is the front card.
 * @returns The tilt in degrees, 0 for the front card and on narrow screens.
 */
export function getStackRotateOffset(itemIndex: number, isFront: boolean): number {
  if (isFront) return 0;
  if (typeof window !== 'undefined' && window.innerWidth <= 900) return 0;
  return itemIndex % 2 === 0 ? -4 : 4;
}