/**
 * @fileoverview Draggable feed card: wires useSwipeGesture's drag props onto the front card.
 */

import React, { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { SwipeGestureResult } from './useSwipeGesture';
import './SwipeCard.css';

type SwipeCardProps = {
  gesture: SwipeGestureResult;
  isStacked?: boolean;
  className?: string;
  children?: ReactNode;
  dragEnabled?: boolean;
  /** Shrink the card while it waits underneath. Off when an outer shell owns the card frame. */
  scaleWhenStacked?: boolean;
};

/**
 * Leaves framer-motion's drag transform off the card; useSwipeGesture moves the outer shell instead.
 * @returns An empty transform.
 */
const stripDragTransform = () => '';

/**
 * One card in the swipe stack. Only the front card is draggable; stacked cards shrink slightly.
 * @param props - Gesture from useSwipeGesture, isStacked, dragEnabled, scaleWhenStacked, className and children.
 * @returns The animated card.
 */
const SwipeCard = ({
  gesture,
  isStacked = false,
  className = '',
  children,
  dragEnabled = true,
  scaleWhenStacked = true,
}: SwipeCardProps) => {
  const isFront = !isStacked;

  const classNames = [
    'pp-swipe-card',
    isFront ? 'pp-swipe-card--front' : 'pp-swipe-card--stacked',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <motion.div
      className={classNames}
      animate={{ scale: isFront || !scaleWhenStacked ? 1 : 0.95 }}
      transition={{ duration: 0.125 }}
      {...(dragEnabled && isFront ? gesture.dragProps : {})}
      transformTemplate={dragEnabled && isFront ? stripDragTransform : undefined}
    >
      <div className="pp-swipe-card__content">{children}</div>
    </motion.div>
  );
};

export default SwipeCard;