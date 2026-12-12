/**
 * @fileoverview Placeholder Rooms feed shown once a mode is chosen.
 */

import React from 'react';
import type { RoomsMode } from './mode';
import { ROOMS_MODE_OPTIONS } from './mode';
import './rooms.css';

export type ActiveFeedProps = {
  mode: RoomsMode;
};

/**
 * Title and subtitle for the chosen mode until the Rooms feed UI ships.
 * @param props - mode: the saved Rooms mode.
 * @returns The placeholder section.
 */
function ActiveFeed({ mode }: ActiveFeedProps) {
  const option = ROOMS_MODE_OPTIONS.find((item) => item.id === mode);

  return (
    <section className="pp-rooms-feed" aria-labelledby="rooms-feed-title">
      <h1 id="rooms-feed-title" className="pp-rooms-feed__title">
        {mode === 'vacancy' ? 'Your vacancy' : 'Find a room'}
      </h1>
      <p className="pp-rooms-feed__subtitle">
        {option?.subtitle ?? 'Your Rooms feed will show up here.'}
      </p>
      <p className="pp-rooms-feed__note">
        Feed UI ships in later Rooms tickets. Mode is saved as{' '}
        <code>{mode}</code>.
      </p>
    </section>
  );
}

export default ActiveFeed;
