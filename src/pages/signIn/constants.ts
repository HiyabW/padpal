/**
 * @fileoverview Sign-in image paths and the landing collage layout.
 */

const bubbleBase = `${process.env.PUBLIC_URL}/sign-in/bubbles`;
const iconBase = `${process.env.PUBLIC_URL}/sign-in/icons`;

export const SIGN_IN_ASSETS = {
  houseMark: `${iconBase}/house-mark.png`,
  bubbles: {
    bubble1: `${bubbleBase}/bubblePic1.jpg`,
    bubble2: `${bubbleBase}/bubblePic2.jpg`,
    bubble3: `${bubbleBase}/bubblePic3.jpg`,
    card0: `${bubbleBase}/card-0.jpeg`,
    card1: `${bubbleBase}/card-1.jpeg`,
    card2: `${bubbleBase}/card-2.jpeg`,
  },
} as const;

/** Circular collage positions as % of the collage stage. */
export const LANDING_COLLAGE = [
  {
    src: SIGN_IN_ASSETS.bubbles.card2,
    size: 58,
    top: 16,
    left: 21,
    zIndex: 5,
    showDots: true,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.bubble1,
    size: 36,
    top: 2,
    left: 0,
    zIndex: 2,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.card0,
    size: 16,
    top: 0,
    left: 74,
    zIndex: 2,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.bubble2,
    size: 22,
    top: 36,
    left: 74,
    zIndex: 3,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.card1,
    size: 34,
    top: 54,
    left: 2,
    zIndex: 3,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.bubble3,
    size: 18,
    top: 68,
    left: 68,
    zIndex: 4,
  },
] as const;
