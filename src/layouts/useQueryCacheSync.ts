/**
 * @fileoverview Hook that writes realtime chat events into the query cache and prefetches tabs.
 */

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../api/queryClient';
import { FEED_STALE_MS, fetchFeed, fetchOwnProfile, fetchProfile } from '../api/queries';
import { setRealtimeCacheHandlers } from '../api/socket';
import { appendMessageToData, fetchChats } from '../pages/chat/chatCache';
import type { ChatMessage, ChatsResponse } from '../types/chat';

/**
 * Delay before prefetching other tabs, so the first screen paints first.
 */
const PREFETCH_DELAY_MS = 1200;

/**
 * Keeps cached screens current from Ably events and warms the other tabs after first paint.
 * @param userId - Signed-in user id, or null when signed out.
 */
export function useQueryCacheSync(userId: string | null): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return undefined;
    const chatsKey = queryKeys.chats(userId);

    setRealtimeCacheHandlers({
      onNewMessage: (payload) => {
        const message = payload as ChatMessage;
        const prev = queryClient.getQueryData<ChatsResponse>(chatsKey);
        if (!prev) return;
        const next = appendMessageToData(prev, message, userId);
        if (next !== prev) {
          queryClient.setQueryData(chatsKey, next);
          return;
        }
        const known = Object.values(prev.messages ?? {}).some((thread) => {
          const sorted = Array.isArray(thread.sortedMessages)
            ? thread.sortedMessages
            : Object.values(thread.sortedMessages || {});
          return sorted.some((entry) => String(entry._id) === String(message._id));
        });
        if (!known) void queryClient.invalidateQueries({ queryKey: chatsKey });
      },
      onMatchCreated: () => {
        void queryClient.invalidateQueries({ queryKey: chatsKey });
      },
    });

    const timer = window.setTimeout(() => {
      void queryClient.prefetchQuery({ queryKey: chatsKey, queryFn: fetchChats });
      void queryClient.prefetchQuery({
        queryKey: queryKeys.feed(userId),
        queryFn: fetchFeed,
        staleTime: FEED_STALE_MS,
      });
      void queryClient.prefetchQuery({
        queryKey: queryKeys.ownProfile(userId),
        queryFn: fetchOwnProfile,
      });
      void queryClient.prefetchQuery({
        queryKey: queryKeys.profile(userId, userId),
        queryFn: () => fetchProfile(userId),
      });
    }, PREFETCH_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
      setRealtimeCacheHandlers({});
    };
  }, [queryClient, userId]);
}
