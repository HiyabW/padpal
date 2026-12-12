/**
 * @fileoverview Feed paging (KAN-191): when the card stack runs low, fetch the next ranked page
 * and append it behind the cards already in the stack.
 */

import { useEffect, useRef } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { fetchFeedPage, type FeedData } from '../../api/queries';
import { queryKeys } from '../../api/queryClient';

/** Fetch the next page once this many cards or fewer are left. */
export const FEED_PREFETCH_AT = 5;

/**
 * Appends a page behind the current stack, skipping anyone already shown this session (a card
 * swiped a moment ago may not be saved server-side yet).
 * @param current - Feed data in the cache.
 * @param page - Next page from the API.
 * @param seen - Emails already shown this session.
 * @returns The merged feed data.
 */
export function appendFeedPage(current: FeedData, page: FeedData, seen: Set<string>): FeedData {
  const users = { ...current.users };
  const images = { ...current.images };
  let added = 0;
  Object.entries(page.users).forEach(([email, user]) => {
    if (seen.has(email) || users[email]) return;
    users[email] = user;
    if (page.images[email]) images[email] = page.images[email];
    added += 1;
  });
  // A page of only already-seen people means the server is catching up on swipes; stop asking.
  return { users, images, hasMore: page.hasMore && added > 0 };
}

/**
 * Loads the next feed page when the visible stack drops to {@link FEED_PREFETCH_AT} cards.
 * @param params - Hook inputs.
 * @param params.queryClient - React Query client holding the feed cache.
 * @param params.userId - Signed-in user's id.
 * @param params.data - Current feed data.
 * @param params.visibleCount - Cards left in the visible stack.
 * @param params.enabled - Whether paging may run (signed in, not preview).
 */
export function useFeedNextPage({
  queryClient,
  userId,
  data,
  visibleCount,
  enabled,
}: {
  queryClient: QueryClient;
  userId: string;
  data: FeedData | undefined;
  visibleCount: number;
  enabled: boolean;
}): void {
  const seenRef = useRef<Set<string>>(new Set());
  const loadingRef = useRef(false);

  useEffect(() => {
    Object.keys(data?.users ?? {}).forEach((email) => seenRef.current.add(email));
  }, [data?.users]);

  useEffect(() => {
    if (!enabled || !data?.hasMore || loadingRef.current) return;
    if (visibleCount > FEED_PREFETCH_AT) return;

    const exclude = Object.values(data.users)
      .map((user) => (user._id ? String(user._id) : ''))
      .filter(Boolean)
      .slice(0, 100);
    loadingRef.current = true;
    fetchFeedPage(exclude)
      .then((page) => {
        queryClient.setQueryData<FeedData>(queryKeys.feed(userId), (prev) =>
          prev ? appendFeedPage(prev, page, seenRef.current) : prev
        );
      })
      .catch(console.error)
      .finally(() => {
        loadingRef.current = false;
      });
  }, [enabled, data, visibleCount, queryClient, userId]);
}
