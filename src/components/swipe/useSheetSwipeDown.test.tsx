import React, { useRef } from 'react';
import { act, render } from '@testing-library/react';
import { useSheetSwipeDown } from './useSheetSwipeDown';

function touch(el: Element, type: string, y: number, x = 100) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const points = type === 'touchend' || type === 'touchcancel' ? [] : [{ clientX: x, clientY: y }];
  Object.defineProperty(event, 'touches', { value: points });
  act(() => {
    el.dispatchEvent(event);
  });
  return event;
}

function Harness({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useSheetSwipeDown({ enabled: true, onClose, sheetRef: ref });
  return (
    <div ref={ref} data-testid="sheet">
      <div data-testid="list">
        <span data-testid="row">row</span>
      </div>
      <div className="pp-neighborhood__map">
        <span data-testid="map">map</span>
      </div>
    </div>
  );
}

describe('useSheetSwipeDown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('follows the finger and closes after a long drag down', () => {
    const onClose = jest.fn();
    const { getByTestId } = render(<Harness onClose={onClose} />);
    const sheet = getByTestId('sheet');
    const row = getByTestId('row');

    touch(row, 'touchstart', 100);
    expect(touch(row, 'touchmove', 250).defaultPrevented).toBe(true);
    expect(sheet.style.transform).toBe('translate3d(0, 150px, 0)');
    touch(row, 'touchend', 250);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(sheet.style.transform).toBe('translate3d(0, 100%, 0)');
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(sheet.style.transform).toBe('');
  });

  it('snaps back after a short drag', () => {
    const onClose = jest.fn();
    const { getByTestId } = render(<Harness onClose={onClose} />);
    const sheet = getByTestId('sheet');
    const row = getByTestId('row');

    touch(row, 'touchstart', 100);
    touch(row, 'touchmove', 120);
    jest.advanceTimersByTime(500);
    touch(row, 'touchmove', 130);
    touch(row, 'touchend', 130);
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');
  });

  it('lets a scrolled list scroll instead of dragging the sheet', () => {
    const onClose = jest.fn();
    const { getByTestId } = render(<Harness onClose={onClose} />);
    const list = getByTestId('list');
    list.scrollTop = 80;

    touch(getByTestId('row'), 'touchstart', 100);
    expect(touch(getByTestId('row'), 'touchmove', 300).defaultPrevented).toBe(false);
    touch(getByTestId('row'), 'touchend', 300);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('leaves map drags and upward or sideways drags alone', () => {
    const onClose = jest.fn();
    const { getByTestId } = render(<Harness onClose={onClose} />);
    const map = getByTestId('map');
    const row = getByTestId('row');

    touch(map, 'touchstart', 100);
    expect(touch(map, 'touchmove', 300).defaultPrevented).toBe(false);
    touch(map, 'touchend', 300);

    touch(row, 'touchstart', 300);
    expect(touch(row, 'touchmove', 200).defaultPrevented).toBe(false);
    touch(row, 'touchend', 200);

    touch(row, 'touchstart', 100, 100);
    touch(row, 'touchmove', 110, 160);
    expect(touch(row, 'touchmove', 300, 160).defaultPrevented).toBe(false);
    touch(row, 'touchend', 300);

    expect(onClose).not.toHaveBeenCalled();
  });
});
