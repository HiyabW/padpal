/**
 * @fileoverview Unit tests for feed pull to refresh (KAN-195): damping, the threshold, and that
 * sideways drags and drags inside a scrolled card never refresh.
 */

import React, { useRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import { PULL_MAX_PX, PULL_THRESHOLD_PX, pullDistance, usePullToRefresh } from './usePullToRefresh';

/**
 * Fires a touch event with one finger at a point.
 * @param el - Target element.
 * @param type - Touch event type.
 * @param x - Client x.
 * @param y - Client y.
 */
function touch(el: Element, type: string, x = 0, y = 0) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const point = [{ clientX: x, clientY: y }];
  Object.defineProperty(event, 'touches', { value: type === 'touchend' ? [] : point });
  act(() => {
    el.dispatchEvent(event);
  });
}

/**
 * Drags one finger straight from one point to another.
 * @param el - Element the finger starts on.
 * @param from - Start point.
 * @param to - End point.
 */
function drag(el: Element, from: [number, number], to: [number, number]) {
  touch(el, 'touchstart', ...from);
  touch(el, 'touchmove', from[0] + (to[0] - from[0]) / 4, from[1] + (to[1] - from[1]) / 4);
  touch(el, 'touchmove', ...to);
  touch(el, 'touchend');
}

/**
 * Feed stand-in with a card scroller.
 * @param props - Refresh callback and enabled flag.
 * @param props.onRefresh - Called on a completed pull.
 * @param props.enabled - Whether pulling is allowed.
 * @returns The harness.
 */
function Harness({ onRefresh, enabled = true }: { onRefresh: () => Promise<unknown>; enabled?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { distance, refreshing } = usePullToRefresh({ containerRef: ref, enabled, onRefresh });
  return (
    <div ref={ref} data-testid="feed">
      <div className="userFeedCardScroll" data-testid="scroller" />
      <span data-testid="state">{refreshing ? 'refreshing' : `d${distance}`}</span>
    </div>
  );
}

describe('pullDistance', () => {
  test('halves the finger travel and caps it', () => {
    expect(pullDistance(-20)).toBe(0);
    expect(pullDistance(100)).toBe(50);
    expect(pullDistance(1000)).toBe(PULL_MAX_PX);
  });
});

describe('usePullToRefresh', () => {
  test('refreshes after a pull past the threshold', async () => {
    const onRefresh = jest.fn(() => Promise.resolve());
    render(<Harness onRefresh={onRefresh} />);

    drag(screen.getByTestId('scroller'), [100, 100], [100, 100 + PULL_THRESHOLD_PX * 2 + 10]);

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('state')).toHaveTextContent('refreshing');
  });

  test('springs back without refreshing on a short pull', () => {
    const onRefresh = jest.fn(() => Promise.resolve());
    render(<Harness onRefresh={onRefresh} />);

    drag(screen.getByTestId('scroller'), [100, 100], [100, 140]);

    expect(onRefresh).not.toHaveBeenCalled();
    expect(screen.getByTestId('state')).toHaveTextContent('d0');
  });

  test('leaves sideways drags to the card swipe', () => {
    const onRefresh = jest.fn(() => Promise.resolve());
    render(<Harness onRefresh={onRefresh} />);

    drag(screen.getByTestId('scroller'), [100, 100], [400, 220]);

    expect(onRefresh).not.toHaveBeenCalled();
  });

  test('does not pull while the card is scrolled down', () => {
    const onRefresh = jest.fn(() => Promise.resolve());
    render(<Harness onRefresh={onRefresh} />);
    const scroller = screen.getByTestId('scroller');
    scroller.scrollTop = 120;

    drag(scroller, [100, 100], [100, 400]);

    expect(onRefresh).not.toHaveBeenCalled();
  });

  test('does nothing while disabled', () => {
    const onRefresh = jest.fn(() => Promise.resolve());
    render(<Harness onRefresh={onRefresh} enabled={false} />);

    drag(screen.getByTestId('scroller'), [100, 100], [100, 400]);

    expect(onRefresh).not.toHaveBeenCalled();
  });
});
