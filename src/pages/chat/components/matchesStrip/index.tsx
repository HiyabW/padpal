/**
 * @fileoverview Horizontal strip of new matches with no messages yet.
 */

import React from 'react';
import './styles.css';
import type { ChatThread } from '../../../../types/chat';

type MatchesStripProps = {
  threads: Array<[string, ChatThread]>;
  onSelect: (threadKey: string) => void;
};

/**
 * New-match avatars that open the thread on tap.
 * @param props - threads and onSelect.
 * @returns The strip, or null when there are no new matches.
 */
const MatchesStrip = ({ threads, onSelect }: MatchesStripProps) => {
  const count = threads.length;
  if (count === 0) return null;

  return (
    <section className="MatchesStrip" aria-label="New matches">
      <p className="MatchesStrip__label">New Matches ({count})</p>
      <div className="MatchesStrip__row">
        {threads.map(([key, thread]) => (
          <button
            key={key}
            type="button"
            className="MatchesStrip__item"
            onClick={() => onSelect(key)}
          >
            <img
              className="MatchesStrip__avatar"
              src={thread.pfp}
              alt={thread.name ? `${thread.name} profile photo` : ''}
            />
            <span className="MatchesStrip__name">{thread.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
};

export default MatchesStrip;
