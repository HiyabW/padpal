/**
 * @fileoverview Horizontal swipe gesture for feed cards: drag with direction lock, threshold
 * commit, arrow-key swipes and programmatic swipes for the action buttons.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  useMotionValue,
  useTransform,
  useDragControls,
  animate,
  type MotionValue,
} from 'framer-motion';

const DEFAULT_THRESHOLD = 120;
const DEFAULT_DIRECTION_LOCK_PX = 10;
const DRAG_COMMIT_DURATION = 0.2;
const PROGRAMMATIC_COMMIT_DURATION = 0.45;

export type SwipeDirection = 'left' | 'right';

const ARROW_KEY_DIRECTIONS: Record<string, SwipeDirection> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

export type SwipeProgrammaticOptions = {
  slow?: boolean;
};

export type UseSwipeGestureOptions = {
  enabled?: boolean;
  isActive?: boolean;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  threshold?: number;
  directionLockPx?: number;
  stackRotateOffset?: number;
};

export type SwipeGestureResult = {
  x: MotionValue<number>;
  rotate: MotionValue<string>;
  shellStyle: Record<string, MotionValue<number> | MotionValue<string>>;
  dragProps: Record<string, unknown>;
  swipeProgrammatic: (direction: SwipeDirection, options?: SwipeProgrammaticOptions) => Promise<void>;
  isDragging: boolean;
  threshold: number;
};

/**
 * Drives a card's x/rotate motion values and commits left/right swipes.
 * @param options - enabled/isActive flags, onSwipeLeft/onSwipeRight, threshold, directionLockPx and stackRotateOffset.
 * @returns Motion values, drag props for the card and swipeProgrammatic for buttons.
 */
export function useSwipeGesture({
  enabled = true,
  isActive = false,
  onSwipeLeft,
  onSwipeRight,
  threshold = DEFAULT_THRESHOLD,
  directionLockPx = DEFAULT_DIRECTION_LOCK_PX,
  stackRotateOffset = 0,
}: UseSwipeGestureOptions = {}): SwipeGestureResult {
  const x = useMotionValue(0);
  const dragControls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);
  const isCommittingRef = useRef(false);
  const pointerStartRef = useRef({ x: 0, y: 0 });
  const axisLockedRef = useRef<'horizontal' | 'vertical' | null>(null);

  const rotateRaw = useTransform(x, [-150, 150], [-18, 18]);
  const rotate = useTransform(() => `${rotateRaw.get() + stackRotateOffset}deg`);

  const commitSwipe = useCallback(
    async (direction: SwipeDirection, { slow = false }: SwipeProgrammaticOptions = {}) => {
      if (isCommittingRef.current || !enabled) return;
      isCommittingRef.current = true;
      const target = direction === 'right' ? window.innerWidth : -window.innerWidth;
      await animate(x, target, {
        duration: slow ? PROGRAMMATIC_COMMIT_DURATION : DRAG_COMMIT_DURATION,
        ease: slow ? 'easeInOut' : 'easeIn',
      });
      if (direction === 'right') {
        onSwipeRight?.();
      } else {
        onSwipeLeft?.();
      }
      x.set(0);
      isCommittingRef.current = false;
    },
    [enabled, onSwipeLeft, onSwipeRight, x]
  );

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
    axisLockedRef.current = null;
    const currentX = x.get();
    if (Math.abs(currentX) >= threshold) {
      commitSwipe(currentX > 0 ? 'right' : 'left');
    } else {
      animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 });
    }
  }, [commitSwipe, threshold, x]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent) => {
      if (!enabled || isCommittingRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('.pp-action-bar')) return;
      pointerStartRef.current = { x: event.clientX, y: event.clientY };
      axisLockedRef.current = null;

      /**
       * Locks the gesture to an axis once the pointer moves far enough; starts the drag if horizontal.
       * @param moveEvent - Pointer move.
       * @returns Nothing.
       */
      const onPointerMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - pointerStartRef.current.x;
        const dy = moveEvent.clientY - pointerStartRef.current.y;
        if (axisLockedRef.current) return;
        if (Math.abs(dx) < directionLockPx && Math.abs(dy) < directionLockPx) {
          return;
        }
        axisLockedRef.current = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
        window.removeEventListener('pointermove', onPointerMove);
        if (axisLockedRef.current === 'horizontal') {
          setIsDragging(true);
          dragControls.start(event);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      /**
       * Removes the pointer listeners when the press ends.
       * @returns Nothing.
       */
      const cleanup = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', cleanup);
        window.removeEventListener('pointercancel', cleanup);
      };
      window.addEventListener('pointerup', cleanup);
      window.addEventListener('pointercancel', cleanup);
    },
    [directionLockPx, dragControls, enabled]
  );

  useEffect(() => {
    if (!isActive || !enabled) return;

    /**
     * Swipes on ArrowLeft/ArrowRight.
     * @param event - Key press.
     * @returns Nothing.
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      const direction = ARROW_KEY_DIRECTIONS[event.key];
      if (!direction) return;
      event.preventDefault();
      commitSwipe(direction);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [enabled, isActive, commitSwipe]);

  const shellStyle = { x, rotate };

  const dragProps = {
    drag: enabled ? 'x' : false,
    dragControls,
    dragListener: false,
    dragConstraints: { left: 0, right: 0 },
    dragElastic: 0.9,
    dragMomentum: false,
    onDrag: (_: unknown, info: { offset: { x: number } }) => x.set(info.offset.x),
    onDragEnd: handleDragEnd,
    onPointerDown: handlePointerDown,
  };

  return {
    x,
    rotate,
    shellStyle,
    dragProps,
    swipeProgrammatic: commitSwipe,
    isDragging,
    threshold,
  };
}