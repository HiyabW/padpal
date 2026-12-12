/**
 * @fileoverview Unit tests for blocking the rubber-band above a card's top and springing the card
 * instead (KAN-195, KAN-201).
 */

import React, { useRef } from 'react';
import { render, screen } from '@testing-library/react';
import {
  bounceDistance,
  FLICK_MIN_SPEED,
  MAX_BOUNCE_PX,
  MAX_STRETCH_PX,
  stretchDistance,
  useNoTopOverscroll,
} from './useNoTopOverscroll';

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
 * Card with a scroller that has the hook attached.
 * @param props - Harness props.
 * @param props.dragStretch - Passed through to the hook.
 * @returns The harness.
 */
function Harness({ dragStretch = false }: { dragStretch?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useNoTopOverscroll(ref, { dragStretch });
  return (
    <div className="userFeedCardDiv" data-testid="card">
      <div ref={ref} data-testid="scroller" />
    </div>
  );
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

  test('stretches the card under the finger and springs it back on release', () => {
    render(<Harness dragStretch />);
    const scroller = screen.getByTestId('scroller');
    const card = screen.getByTestId('card');
    touch(scroller, 'touchstart', 100, 100);
    touch(scroller, 'touchmove', 100, 160);
    expect(card.style.translate).toBe(`0 ${stretchDistance(60)}px`);
    touch(scroller, 'touchend', 100, 160);
    expect(card.style.translate).toBe('');
    expect(card.style.transition).toContain('translate');
  });

  test('leaves the card in place on the feed, where pull to refresh moves the stack', () => {
    render(<Harness />);
    const scroller = screen.getByTestId('scroller');
    touch(scroller, 'touchstart', 100, 100);
    touch(scroller, 'touchmove', 100, 160);
    expect(screen.getByTestId('card').style.translate).toBeFalsy();
  });
});

describe('stretchDistance', () => {
  test('damps the finger travel and caps it', () => {
    expect(stretchDistance(-20)).toBe(0);
    expect(stretchDistance(40)).toBeLessThan(40);
    expect(stretchDistance(10_000)).toBe(MAX_STRETCH_PX);
  });
});

describe('bounceDistance', () => {
  test('ignores slow scrolls and caps fast flicks', () => {
    expect(bounceDistance(FLICK_MIN_SPEED / 2)).toBe(0);
    expect(bounceDistance(FLICK_MIN_SPEED)).toBeGreaterThan(0);
    expect(bounceDistance(100)).toBe(MAX_BOUNCE_PX);
  });
});
