/**
 * @fileoverview Screen-edge glow that fades in as a card is dragged toward pass or match.
 */

import React from 'react';
import { createPortal } from 'react-dom';
import { motion, useTransform } from 'framer-motion';
import type { SwipeGestureResult } from './useSwipeGesture';
import './SwipeEdgeGlow.css';

const EDGE_OPACITY_MAX = 0.55;
/** Drag distance before either glow starts to show. */
const DEAD_ZONE_PX = 10;

type SwipeEdgeGlowProps = {
  gesture: SwipeGestureResult;
  active?: boolean;
};

/**
 * Left (pass) and right (match) edge glows whose opacity follows the drag distance.
 * @param props - Gesture from useSwipeGesture and whether the glow is active.
 * @returns A portal with both glows, or null when inactive.
 */
const SwipeEdgeGlow = ({ gesture, active = false }: SwipeEdgeGlowProps) => {
  const { x, threshold } = gesture;

  const passOpacity = useTransform(x, (v) => {
    if (v >= -DEAD_ZONE_PX) return 0;
    return Math.min(Math.abs(v) / threshold, 1) * EDGE_OPACITY_MAX;
  });

  const matchOpacity = useTransform(x, (v) => {
    if (v <= DEAD_ZONE_PX) return 0;
    return Math.min(v / threshold, 1) * EDGE_OPACITY_MAX;
  });

  if (!active || typeof document === 'undefined') return null;

  return createPortal(
    <div className="pp-swipe-edge-glow" aria-hidden="true">
      <motion.div
        className="pp-swipe-edge-glow__panel pp-swipe-edge-glow__panel--pass"
        style={{ opacity: passOpacity }}
      />
      <motion.div
        className="pp-swipe-edge-glow__panel pp-swipe-edge-glow__panel--match"
        style={{ opacity: matchOpacity }}
      />
    </div>,
    document.body
  );
};

export default SwipeEdgeGlow;