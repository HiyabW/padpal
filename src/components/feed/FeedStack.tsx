/**
 * @fileoverview Card stack for the feed: renders the first few items (best match first) as a
 * stack with only the front card interactive, plus loading and empty states.
 */

import React, { useMemo, type ReactNode } from 'react';
import { getStackRotateOffset, VISIBLE_STACK_DEPTH } from './getStackRotateOffset';
import './FeedStack.css';

/**
 * Empty state shown when the feed has no more candidates.
 * @returns The empty-state block.
 */
function DefaultEmpty() {
  return (
    <div className="pp-feed-stack__empty">
      <h1 className="pp-feed-stack__empty-title">
        no more candidates, come back later!
      </h1>
    </div>
  );
}

export type FeedStackCardMeta = {
  stackIndex: number;
  isFront: boolean;
  itemIndex: number;
  stackRotateOffset: number;
};

type FeedStackProps<T = unknown> = {
  /** Cards in ranked order: `items[0]` is the front card. */
  items?: T[];
  isLoading?: boolean;
  isEmpty?: boolean;
  renderCard: (item: T, meta: FeedStackCardMeta) => ReactNode;
  loadingSlot?: ReactNode;
  emptySlot?: ReactNode;
  className?: string;
};

/**
 * Renders the visible top of the card stack.
 * @param props - Items, renderCard, loading/empty flags and their optional slots, extra className.
 * @returns The stack, the loading slot, or the empty state.
 */
function FeedStack<T = unknown>({
  items = [],
  isLoading = false,
  isEmpty = false,
  renderCard,
  loadingSlot,
  emptySlot,
  className = '',
}: FeedStackProps<T>) {
  // Back cards render first in the DOM so the front card paints on top.
  const visibleItems = useMemo(() => items.slice(0, VISIBLE_STACK_DEPTH).reverse(), [items]);

  const rootClass = ['pp-feed-stack', className].filter(Boolean).join(' ');

  if (isLoading) {
    return <>{loadingSlot}</>;
  }

  if (isEmpty) {
    return <div className={rootClass}>{emptySlot ?? <DefaultEmpty />}</div>;
  }

  return (
    <div className={rootClass}>
      <div className="pp-feed-stack__cards">
        {visibleItems.map((item, visibleIndex) => {
          // Counted from the back of the list so a card keeps its tilt as the front is swiped away.
          const itemIndex = items.length - visibleItems.length + visibleIndex;
          const isFront = visibleIndex === visibleItems.length - 1;
          const stackIndex = visibleItems.length - 1 - visibleIndex;
          const stackRotateOffset = getStackRotateOffset(itemIndex, isFront);

          return renderCard(item, {
            stackIndex,
            isFront,
            itemIndex,
            stackRotateOffset,
          });
        })}
      </div>
    </div>
  );
}

export default FeedStack;