/**
 * @fileoverview Chat page: matches strip, searchable inbox and the open chat room,
 * backed by the cached chats query.
 */

import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import './styles.css';
import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import ChatPreview from './components/chatPreview';
import ChatRoom from './components/chatRoom';
import { isIosApp, useEdgeSwipeBack } from '../../components/nav/useEdgeSwipeBack';
import ChatListSearch from './components/chatListSearch';
import MatchesStrip from './components/matchesStrip';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import { queryKeys } from '../../api/queryClient';
import { useAuth } from '../../context/AuthContext';
import {
  clearChatSocketHandlers,
  setChatSocketHandlers,
} from '../../api/socket';
import { ChatSkeleton } from '../../components/skeleton';
import type { ChatMessage, ChatsResponse } from '../../types/chat';
import {
  CHAT_MESSAGE_LIMIT,
  appendMessageToData,
  fetchChats,
  findPartnerId,
  prependOlderMessagesToData,
} from './chatCache';
import { PREVIEW_CHATS } from './previewData';
import {
  isInboxThread,
  isNewMatchThread,
  sortThreads,
  threadMatchesQuery,
} from './threadHelpers';

/**
 * Chats screen. `?preview=1` renders fixture chats without the API.
 * @returns The chats page.
 */
const Chat = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const previewMode =
    process.env.NODE_ENV === 'development' &&
    searchParams.get('preview') === '1';
  // `?skeleton=1` pins the Matches shimmer for layout QA (KAN-57).
  const forceSkeleton = searchParams.get('skeleton') === '1';
  const deepLinkUserId = searchParams.get('user');
  const { user, loading, isAuthenticated } = useAuth();
  const myId = user?.id;
  const [selectedUser, setSelectedUser] = useState<string | false>(false);
  const queryClient = useQueryClient();
  const chatsQuery = useQuery({
    queryKey: queryKeys.chats(myId ? String(myId) : ''),
    queryFn: fetchChats,
    enabled: !previewMode && !forceSkeleton && isAuthenticated && Boolean(myId),
  });
  const [previewData, setPreviewData] = useState<ChatsResponse | null>(null);
  const data = previewMode ? previewData : chatsQuery.data ?? null;
  const isLoaded =
    previewMode || forceSkeleton || (Boolean(myId) && !chatsQuery.isPending);
  const [justSent, setJustSent] = useState<string | null>(null);
  const [currViewMobile, setCurrViewMobile] = useState('ChatPreview');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  /** Session unread until KAN-102 persists last-read on the API. */
  const [clientUnreadKeys, setClientUnreadKeys] = useState<Set<string>>(
    () => new Set()
  );
  const deepLinkAppliedRef = useRef(false);
  const selectedUserRef = useRef<string | false>(false);
  const listRef = useRef<HTMLElement | null>(null);
  const roomRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hadRoomRef = useRef(false);
  selectedUserRef.current = selectedUser;

  const setData = useCallback(
    (update: (prev: ChatsResponse | null) => ChatsResponse | null) => {
      if (previewMode) {
        setPreviewData(update);
        return;
      }
      queryClient.setQueryData<ChatsResponse>(
        queryKeys.chats(myId ? String(myId) : ''),
        (prev) => update(prev ?? null) ?? undefined
      );
    },
    [previewMode, queryClient, myId]
  );

  const markThreadRead = useCallback(
    (threadKey: string) => {
      setClientUnreadKeys((prev) => {
        if (!prev.has(threadKey)) return prev;
        const next = new Set(prev);
        next.delete(threadKey);
        return next;
      });
      setData((prev) => {
        if (!prev?.messages?.[threadKey]) return prev;
        return {
          ...prev,
          messages: {
            ...prev.messages,
            [threadKey]: {
              ...prev.messages[threadKey],
              hasUnread: false,
              unreadCount: 0,
            },
          },
        };
      });
      if (previewMode) return;
      const partnerId = threadKey;
      void apiFetch('/chat/markRead', {
        method: 'POST',
        body: JSON.stringify({ partnerId }),
      }).catch(() => {
        /* KAN-102 endpoint may not exist yet */
      });
    },
    [previewMode, setData]
  );

  // AppShell writes realtime messages into the cache; the page only tracks unread state.
  const handleIncomingMessage = useCallback(
    (message: ChatMessage) => {
      setJustSent(null);
      const partnerId = findPartnerId(message, myId);
      const openKey = selectedUserRef.current;
      const isOpen =
        openKey &&
        (String(openKey) === partnerId ||
          String(data?.messages?.[String(openKey)]?.id) === partnerId);
      if (
        !isOpen &&
        String(message.from) !== String(myId) &&
        partnerId
      ) {
        setClientUnreadKeys((prev) => {
          if (prev.has(partnerId)) return prev;
          const next = new Set(prev);
          next.add(partnerId);
          return next;
        });
      }
    },
    [myId, data?.messages]
  );

  const handleOutgoingMessage = useCallback(
    (message: ChatMessage) => {
      setData((prev) => appendMessageToData(prev, message, myId));
      setJustSent(null);
    },
    [myId, setData]
  );

  const handleOlderMessagesLoaded = useCallback(
    (partnerId: string, olderMessages: ChatMessage[], hasMore: boolean) => {
      setData((prev) =>
        prependOlderMessagesToData(prev, partnerId, olderMessages, hasMore)
      );
    },
    [setData]
  );

  const socketHandlersRef = useRef({ handleIncomingMessage });
  socketHandlersRef.current = { handleIncomingMessage };

  useEffect(() => {
    if (previewMode) {
      setPreviewData(PREVIEW_CHATS);
      return;
    }
    if (forceSkeleton || loading) return;
    if (!isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [loading, isAuthenticated, navigate, previewMode, forceSkeleton]);

  useEffect(() => {
    if (previewMode || !isAuthenticated) return;

    setChatSocketHandlers({
      onNewMessage: (message) =>
        socketHandlersRef.current.handleIncomingMessage(message as ChatMessage),
    });

    return () => clearChatSocketHandlers();
  }, [isAuthenticated, previewMode]);

  const messages = data?.messages;
  const threads = useMemo(
    () => (messages ? sortThreads(Object.entries(messages)) : []),
    [messages]
  );
  const isSearching = deferredSearch.trim().length > 0;

  const newMatchThreads = useMemo(
    () => threads.filter(([, thread]) => isNewMatchThread(thread)),
    [threads]
  );
  const inboxThreads = useMemo(
    () => threads.filter(([, thread]) => isInboxThread(thread)),
    [threads]
  );
  const searchResults = useMemo(
    () =>
      threads.filter(([, thread]) =>
        threadMatchesQuery(thread, deferredSearch)
      ),
    [threads, deferredSearch]
  );
  const visibleInbox = isSearching ? searchResults : inboxThreads;
  const showNewMatches = !isSearching && newMatchThreads.length > 0;

  useEffect(() => {
    deepLinkAppliedRef.current = false;
  }, [deepLinkUserId]);

  useEffect(() => {
    const resetAt = (location.state as { chatListResetAt?: number } | null)
      ?.chatListResetAt;
    if (!resetAt) return;
    setCurrViewMobile('ChatPreview');
    setSelectedUser(false);
    setJustSent(null);
    setSearchQuery('');
  }, [location.state]);

  useEffect(() => {
    if (!deepLinkUserId || !isLoaded || deepLinkAppliedRef.current) return;

    const matchPreview = (
      location.state as {
        matchPreview?: { id?: string; name?: string; pfp?: string };
      } | null
    )?.matchPreview;

    const existing = messages
      ? Object.entries(messages).find(
          ([key, thread]) =>
            String(key) === String(deepLinkUserId) ||
            String(thread.id) === String(deepLinkUserId)
        )
      : undefined;

    if (existing) {
      deepLinkAppliedRef.current = true;
      setSelectedUser(existing[0]);
      setCurrViewMobile('ChatRoomGrid');
      markThreadRead(existing[0]);
      return;
    }

    // Match overlay may land before getChats includes the new mutual thread.
    // Seed a zero-message thread from the overlay preview so Send a message
    // still opens the room (KAN-147).
    if (
      !matchPreview ||
      String(matchPreview.id) !== String(deepLinkUserId)
    ) {
      return;
    }

    const threadKey = String(deepLinkUserId);
    deepLinkAppliedRef.current = true;
    setData((prev) => ({
      ...(prev || {}),
      messages: {
        ...(prev?.messages || {}),
        [threadKey]: {
          id: threadKey,
          name: matchPreview.name || '',
          pfp: matchPreview.pfp || '',
          sortedMessages: [],
          hasMore: false,
        },
      },
    }));
    setSelectedUser(threadKey);
    setCurrViewMobile('ChatRoomGrid');
  }, [
    deepLinkUserId,
    isLoaded,
    messages,
    location.state,
    markThreadRead,
    setData,
  ]);

  const openThread = useCallback(
    (key: string) => {
      setSelectedUser(key);
      setCurrViewMobile('ChatRoomGrid');
      markThreadRead(key);
    },
    [markThreadRead]
  );

  const closeThread = useCallback(() => {
    setCurrViewMobile('ChatPreview');
    setJustSent(null);
  }, []);

  const showList = currViewMobile === 'ChatPreview';
  const showRoom = currViewMobile === 'ChatRoomGrid';

  useEdgeSwipeBack({
    enabled: isIosApp && showRoom,
    onBack: closeThread,
    getTarget: () => stageRef.current,
    translate: (dx) => `translate3d(min(0px, calc(-50% + ${dx}px)), 0, 0)`,
  });

  useLayoutEffect(() => {
    if (listRef.current) listRef.current.inert = !showList;
    if (roomRef.current) roomRef.current.inert = !showRoom;
  }, [showList, showRoom]);

  useEffect(() => {
    if (showRoom) {
      hadRoomRef.current = true;
      return;
    }
    if (!hadRoomRef.current) return;
    listRef.current?.focus({ preventScroll: true });
  }, [showRoom]);
  const selectedThread =
    selectedUser && messages ? messages[selectedUser] : undefined;

  return (
    <div className="Chat">
      {(!isLoaded || forceSkeleton) &&
        (previewMode || isAuthenticated || forceSkeleton) && <ChatSkeleton />}

      {isLoaded &&
        !forceSkeleton &&
        (previewMode || isAuthenticated) &&
        messages && (
        <div className="Chat__panel">
          <div
            ref={stageRef}
            className={`Chat__stage ${showRoom ? 'is-room' : ''}`}
          >
          <section
            ref={listRef}
            tabIndex={-1}
            className={`Chat__list ${showList ? 'is-active' : 'is-hidden'}${
              showNewMatches ? ' has-new-matches' : ''
            }`}
            aria-label="Matches list"
            aria-hidden={!showList}
          >
            <header className="Chat__header">
              <h1 className="Chat__title">Matches</h1>
              <ChatListSearch value={searchQuery} onChange={setSearchQuery} />
            </header>

            {!isSearching ? (
              <MatchesStrip threads={newMatchThreads} onSelect={openThread} />
            ) : null}

            <p className="Chat__sectionLabel" id="chat-messages-heading">
              Messages
            </p>

            <div
              className="Chat__conversations"
              aria-labelledby="chat-messages-heading"
            >
              {threads.length === 0 ? (
                <p className="Chat__empty">
                  No chats yet — match with someone first.
                </p>
              ) : isSearching && visibleInbox.length === 0 ? (
                <p className="Chat__empty">No matches for “{searchQuery.trim()}”.</p>
              ) : !isSearching && inboxThreads.length === 0 ? (
                <p className="Chat__empty">
                  New matches are up top — say hi to start a chat.
                </p>
              ) : (
                visibleInbox.map(([key, thread]) => (
                  <ChatPreview
                    key={key}
                    userId={key}
                    user={thread}
                    justSent={justSent}
                    selectedUser={selectedThread}
                    unread={clientUnreadKeys.has(key)}
                    onOpen={openThread}
                  />
                ))
              )}
            </div>
          </section>

          <section
            ref={roomRef}
            className={`Chat__room ${showRoom ? 'is-active' : 'is-hidden'}`}
            aria-label="Chat room"
            aria-hidden={!showRoom}
          >
            {selectedThread ? (
              <ChatRoom
                user={selectedThread}
                justSent={justSent}
                setJustSent={setJustSent}
                onBack={closeThread}
                active={showRoom}
                onMessageSent={previewMode ? undefined : handleOutgoingMessage}
                onOlderMessagesLoaded={
                  previewMode ? undefined : handleOlderMessagesLoaded
                }
                messageLimit={CHAT_MESSAGE_LIMIT}
                previewMode={previewMode}
              />
            ) : (
              <p className="Chat__empty Chat__empty--room">Select a chat</p>
            )}
          </section>
          </div>
        </div>
      )}

      {!previewMode && !loading && !isAuthenticated && (
        <div className="Chat__empty">
          <p>Session expired, please log back in.</p>
        </div>
      )}
    </div>
  );
};

export default Chat;
