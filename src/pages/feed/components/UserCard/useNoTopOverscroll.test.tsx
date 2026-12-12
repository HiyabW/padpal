/**
 * @fileoverview Unit tests for blocking the rubber-band above a card's top (KAN-195).
 */

import React, { useRef } from 'react';
import { render, screen } from '@testing-library/react';
import { useNoTopOverscroll } from './useNoTopOverscroll';

/**
 * Fires a one-finger touch event.
 * @param el - Target element.
 * @param type - Event type.
 * @param x - Client x.
 * @param y - Client y.
 * @returns The dispatched event.
 */
function touch(el: Element, type: string, x: number, y: number): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', { value: [{ clientX: x, clientY: y }] });
  el.dispatchEvent(event);
  return event;
}

/**
 * Card scroller with the hook attached.
 * @returns The harness.
 */
function Harness() {
  const ref = useRef<HTMLDivElement | null>(null);
  useNoTopOverscroll(ref);
  return <div ref={ref} data-testid="scroller" />;
}

describe('useNoTopOverscroll', () => {
  test('cancels a downward drag that starts at the top', () => {
    render(<Harness />);
    const scroller = screen.getByTestId('scroller');
    touch(scroller, 'touchstart', 100, 100);
    expect(touch(scroller, 'touchmove', 100, 140).defaultPrevented).toBe(true);
  });

  test('lets an upward drag scroll the card', () => {
    render(<Harness />);
    const scroller = screen.getByTestId('scroller');
    touch(scroller, 'touchstart', 100, 300);
    expect(touch(scroller, 'touchmove', 100, 240).defaultPrevented).toBe(false);
  });

  test('lets a downward drag scroll back up once the card is scrolled', () => {
    render(<Harness />);
    const scroller = screen.getByTestId('scroller');
    scroller.scrollTop = 200;
    touch(scroller, 'touchstart', 100, 100);
    expect(touch(scroller, 'touchmove', 100, 160).defaultPrevented).toBe(false);
  });

  test('leaves sideways drags alone', () => {
    render(<Harness />);
    const scroller = screen.getByTestId('scroller');
    touch(scroller, 'touchstart', 100, 100);
    expect(touch(scroller, 'touchmove', 180, 110).defaultPrevented).toBe(false);
  });
});
