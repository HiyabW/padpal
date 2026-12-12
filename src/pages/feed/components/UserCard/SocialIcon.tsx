/**
 * @fileoverview Instagram, X and TikTok brand marks for card social chips.
 */

import React from 'react';

type SocialKind = 'ig' | 'x' | 'tiktok';

type SocialIconProps = {
  kind: SocialKind;
  className?: string;
};

/**
 * Brand marks for hero social chips (KAN-64 mockup).
 * @param props - kind ('ig', 'x' or 'tiktok') and className.
 * @returns The icon.
 */
function SocialIcon({ kind, className }: SocialIconProps) {
  if (kind === 'ig') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        width="22"
        height="22"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="ppIg" cx="30%" cy="107%" r="150%">
            <stop offset="0%" stopColor="#fdf497" />
            <stop offset="5%" stopColor="#fdf497" />
            <stop offset="45%" stopColor="#fd5949" />
            <stop offset="60%" stopColor="#d6249f" />
            <stop offset="90%" stopColor="#285AEB" />
          </radialGradient>
        </defs>
        <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="url(#ppIg)" />
        <circle cx="12" cy="12" r="4.5" fill="none" stroke="#fff" strokeWidth="1.7" />
        <circle cx="17.4" cy="6.6" r="1.25" fill="#fff" />
      </svg>
    );
  }

  if (kind === 'x') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        width="22"
        height="22"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#000" />
        <path
          fill="#fff"
          d="M16.7 6h1.8l-3.9 4.5L19 18h-3.3l-2.6-3.4L10 18H8.2l4.2-4.8L7 6h3.4l2.3 3.1L16.7 6zm-.6 10.8h1l-6.5-8.5h-1l6.5 8.5z"
        />
      </svg>
    );
  }

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="22" height="22" rx="5" fill="#010101" />
      <path
        fill="#fff"
        d="M14.6 9.4c-.4-.2-.7-.5-.9-.9-.1-.2-.1-.4-.1-.8V7.2h-1.7c0 .5 0 1 0 1.5v4.5c0 .7-.2 1.2-.6 1.6-.4.4-.9.6-1.5.6-.6 0-1.1-.2-1.5-.6-.4-.4-.6-.9-.6-1.5 0-.6.2-1.1.6-1.5.3-.3.7-.5 1.1-.6v-1.8c-1 .1-1.8.5-2.5 1.2-.7.7-1.1 1.6-1.1 2.7 0 1.1.4 2 1.1 2.7.7.7 1.6 1.1 2.7 1.1 1.1 0 2-.4 2.7-1.1.5-.5.8-1.1.9-1.8h.1V11c.5.4 1.1.6 1.8.6V9.8c-.5 0-.9-.1-1.3-.4z"
      />
      <path
        fill="#25F4EE"
        d="M16.9 8.3c.5-.6.8-1.3.8-2.1h-1.7c0 .5-.2.9-.5 1.3-.3.3-.7.5-1.2.6v1.7c1-.1 1.9-.5 2.6-1.5z"
        opacity="0.9"
      />
      <path
        fill="#FE2C55"
        d="M14.3 9.8v1.7c1.3 0 2.4-.5 3.2-1.4.5-.5.8-1.1.9-1.8h-1.8c-.2.6-.7 1.1-1.4 1.4-.3.1-.6.1-.9.1z"
        opacity="0.85"
      />
    </svg>
  );
}

export type { SocialKind };
export default SocialIcon;
