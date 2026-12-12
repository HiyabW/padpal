/**
 * @fileoverview Floating circular avatar bubble used by the match overlay.
 */

import React, { memo, type CSSProperties } from 'react';
import './GlassBubble.css';

/** Diameter as % of parent width — same sizing tokens as the prior glass bubble. */
const SIZE_PERCENT = {
  sm: 9.6,
  md: 13.2,
  lg: 19.2,
} as const;

const PHOTO_SIZE = 512;

type GlassBubbleSize = keyof typeof SIZE_PERCENT;

type BubblePhotoProps = {
  src: string;
  className?: string;
};

/**
 * Eagerly loaded square photo inside a bubble.
 * @param props - Image src and optional className.
 * @returns The image element.
 */
function BubblePhoto({ src, className }: BubblePhotoProps) {
  return (
    <img
      src={src}
      alt=""
      width={PHOTO_SIZE}
      height={PHOTO_SIZE}
      decoding="async"
      loading="eager"
      fetchPriority="high"
      className={className}
    />
  );
}

export type GlassBubbleProps = {
  size?: GlassBubbleSize;
  imageSrc: string;
  floatVariant?: number;
  anchorX?: string;
  anchorY?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * Flat circular avatar with a soft outer aura and specular shine highlights.
 * Keeps the prior GlassBubble sizing/float API for MatchOverlay.
 */
const GlassBubble = memo(function GlassBubble({
  size = 'lg',
  imageSrc,
  floatVariant = 0,
  anchorX = '0',
  anchorY = '0',
  className = '',
  style,
}: GlassBubbleProps) {
  const diameter = `${SIZE_PERCENT[size]}%`;

  return (
    <div
      className={`feature-glass-bubble-float feature-glass-bubble-float--${floatVariant} ${className}`.trim()}
      style={{ width: diameter, ...style }}
      aria-hidden="true"
    >
      <div
        className="feature-glass-bubble"
        style={{
          ['--bubble-tx' as string]: anchorX,
          ['--bubble-ty' as string]: anchorY,
        }}
      >
        <BubblePhoto src={imageSrc} className="feature-glass-bubble__photo" />
        <span className="feature-glass-bubble__shine" />
      </div>
    </div>
  );
});

export default GlassBubble;
