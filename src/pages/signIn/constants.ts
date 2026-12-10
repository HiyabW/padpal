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

/** Circular collage positions as % of the collage stage (KAN-10 landing.png). */
export const LANDING_COLLAGE = [
  {
    src: SIGN_IN_ASSETS.bubbles.card2,
    size: 70,
    top: 14,
    left: 15,
    zIndex: 5,
    showDots: true,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.bubble1,
    size: 46,
    top: 0,
    left: -12,
    zIndex: 2,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.card0,
    size: 20,
    top: -2,
    left: 72,
    zIndex: 2,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.bubble2,
    size: 26,
    top: 38,
    left: 76,
    zIndex: 3,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.card1,
    size: 44,
    top: 56,
    left: -14,
    zIndex: 3,
  },
  {
    src: SIGN_IN_ASSETS.bubbles.bubble3,
    size: 22,
    top: 72,
    left: 68,
    zIndex: 4,
  },
] as const;
