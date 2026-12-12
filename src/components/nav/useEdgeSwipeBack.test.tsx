import React, { useRef } from 'react';
import { act, render } from '@testing-library/react';
import { useEdgeSwipeBack } from './useEdgeSwipeBack';

jest.mock('../../native/capacitor', () => ({ nativePlatform: 'ios' }));

function touch(type: string, x: number, y = 300) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const points = type === 'touchend' || type === 'touchcancel' ? [] : [{ clientX: x, clientY: y }];
  Object.defineProperty(event, 'touches', { value: points });
  act(() => {
    document.body.dispatchEvent(event);
  });
  return event;
}

function Harness({ enabled = true, onBack }: { enabled?: boolean; onBack: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEdgeSwipeBack({ enabled, onBack, getTarget: () => ref.current });
  return <div ref={ref} data-testid="target" />;
}

describe('useEdgeSwipeBack', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('drags the target and goes back after a long edge swipe', () => {
    const onBack = jest.fn();
    const { getByTestId } = render(<Harness onBack={onBack} />);
    const target = getByTestId('target');

    touch('touchstart', 5);
    const move = touch('touchmove', 205);
    expect(move.defaultPrevented).toBe(true);
    expect(target.style.transform).toBe('translate3d(200px, 0, 0)');

    touch('touchend', 205);
    expect(target.style.transform).toBe('translate3d(390px, 0, 0)');
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(onBack).toHaveBeenCalledTimes(1);
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(target.style.transform).toBe('');
  });

  it('starts from a thumb-width zone, not only the very edge', () => {
    const onBack = jest.fn();
    render(<Harness onBack={onBack} />);

    touch('touchstart', 44);
    touch('touchmove', 244);
    touch('touchend', 244);
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('snaps back on a short swipe', () => {
    const onBack = jest.fn();
    const { getByTestId } = render(<Harness onBack={onBack} />);
    const target = getByTestId('target');

    touch('touchstart', 5);
    touch('touchmove', 30);
    jest.advanceTimersByTime(500);
    touch('touchmove', 40);
    touch('touchend', 40);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(onBack).not.toHaveBeenCalled();
    expect(target.style.transform).toBe('');
  });

  it('ignores touches away from the edge and vertical drags', () => {
    const onBack = jest.fn();
    const { getByTestId } = render(<Harness onBack={onBack} />);
    const target = getByTestId('target');

    touch('touchstart', 120);
    expect(touch('touchmove', 330).defaultPrevented).toBe(false);
    touch('touchend', 330);

    touch('touchstart', 5, 300);
    touch('touchmove', 12, 360);
    expect(touch('touchmove', 300, 360).defaultPrevented).toBe(false);
    touch('touchend', 300);

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(onBack).not.toHaveBeenCalled();
    expect(target.style.transform).toBe('');
  });

  it('does nothing while disabled', () => {
    const onBack = jest.fn();
    render(<Harness enabled={false} onBack={onBack} />);
    touch('touchstart', 5);
    expect(touch('touchmove', 300).defaultPrevented).toBe(false);
    touch('touchend', 300);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(onBack).not.toHaveBeenCalled();
  });
});
