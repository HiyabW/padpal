import { useNavigate, useSearchParams } from 'react-router-dom';
import './styles.css';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import ChatPreview from './components/chatPreview';
import ChatRoom from './components/chatRoom';
import MatchesStrip from './components/matchesStrip';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  clearChatSocketHandlers,
  setChatSocketHandlers,
} from '../../api/socket';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import { ChatSkeleton } from '../../components/skeleton';
import type { ChatMessage, ChatThread, ChatsResponse } from '../../types/chat';
import { PREVIEW_CHATS } from './previewData';
import { sortThreads } from './threadHelpers';

const CHAT_MESSAGE_LIMIT = 25;

function findPartnerId(message: ChatMessage, myId: string | undefined) {
  return String(message.from) === String(myId)
    ? String(message.to)
    : String(message.from);
}

function prependOlderMessagesToData(
  prevData: ChatsResponse | null,
  partnerId: string,
  olderMessages: ChatMessage[],
  hasMore: boolean
): ChatsResponse | null {
  if (!prevData?.messages) return prevData;

  const chatKey =
    prevData.messages[partnerId] != null
      ? partnerId
      : Object.keys(prevData.messages).find(
          (key) => String(prevData.messages![key].id) === String(partnerId)
        );

  if (!chatKey) return prevData;

  const chat = prevData.messages[chatKey];
  const existing = Array.isArray(chat.sortedMessages)
    ? chat.sortedMessages
    : Object.values(chat.sortedMessages || {});
  const existingIds = new Set(existing.map((entry) => String(entry._id)));
  const uniqueOlder = olderMessages.filter(
    (entry) => !existingIds.has(String(entry._id))
  );

  if (uniqueOlder.length === 0 && chat.hasMore === hasMore) {
    return prevData;
  }

  return {
    ...prevData,
    messages: {
      ...prevData.messages,
      [chatKey]: {
        ...chat,
        sortedMessages: [...existing, ...uniqueOlder],
        hasMore,
      },
    },
  };
}

function appendMessageToData(
  prevData: ChatsResponse | null,
  message: ChatMessage,
  myId: string | undefined
): ChatsResponse | null {
  if (!prevData?.messages) return prevData;

  const partnerId = findPartnerId(message, myId);
  const chat =
    prevData.messages[partnerId] ||
    Object.values(prevData.messages).find(
      (entry) => String((entry as ChatThread).id) === partnerId
    );

  if (!chat) return prevData;

  const chatKey =
    prevData.messages[partnerId] != null
      ? partnerId
      : Object.keys(prevData.messages).find(
          (key) => String(prevData.messages![key].id) === partnerId
        );

  if (!chatKey) return prevData;

  const existing = Array.isArray(chat.sortedMessages)
    ? chat.sortedMessages
    : Object.values(chat.sortedMessages || {});
  if (existing.some((entry) => String(entry._id) === String(message._id))) {
    return prevData;
  }

  return {
    ...prevData,
    messages: {
      ...prevData.messages,
      [chatKey]: {
        ...chat,
        sortedMessages: [message, ...existing],
      },
    },
  };
}

const Chat = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const previewMode =
    process.env.NODE_ENV === 'development' &&
    searchParams.get('preview') === '1';
  const deepLinkUserId = searchParams.get('user');
  const { user, loading, isAuthenticated } = useAuth();
  const myId = user?.id;
  const [selectedUser, setSelectedUser] = React.useState<string | false>(false);
  const [data, setData] = React.useState<ChatsResponse | null>(null);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [justSent, setJustSent] = React.useState<string | null>(null);
  const [currViewMobile, setCurrViewMobile] = React.useState('ChatPreview');
  const deepLinkAppliedRef = useRef(false);

  const fetchData = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const response = await apiFetch('/chat/getChats', {
        method: 'POST',
        body: JSON.stringify({ limit: CHAT_MESSAGE_LIMIT }),
      });
      const nextData = (await response.json()) as ChatsResponse;
      setData(nextData);
      setIsLoaded(true);
    } catch (err) {
      console.error('[Chat] fetchData error:', err);
      setIsLoaded(true);
    }
  }, [isAuthenticated]);

  const handleIncomingMessage = useCallback(
    (message: ChatMessage) => {
      setData((prev) => appendMessageToData(prev, message, myId));
      setJustSent(null);
    },
    [myId]
  );

  const handleOutgoingMessage = useCallback(
    (message: ChatMessage) => {
      setData((prev) => appendMessageToData(prev, message, myId));
      setJustSent(null);
    },
    [myId]
  );

  const handleOlderMessagesLoaded = useCallback(
    (partnerId: string, olderMessages: ChatMessage[], hasMore: boolean) => {
      setData((prev) =>
        prependOlderMessagesToData(prev, partnerId, olderMessages, hasMore)
      );
    },
    []
  );

  const handleMatchCreated = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const socketHandlersRef = useRef({
    handleIncomingMessage,
    handleMatchCreated,
  });

  socketHandlersRef.current = {
    handleIncomingMessage,
    handleMatchCreated,
  };

  useEffect(() => {
    if (previewMode) {
      setData(PREVIEW_CHATS);
      setIsLoaded(true);
      return;
    }
    if (loading) return;
    if (!isAuthenticated) {
      navigate('/', { replace: true });
      return;
    }
    fetchData();
  }, [loading, isAuthenticated, fetchData, navigate, previewMode]);

  useEffect(() => {
    if (previewMode || !isAuthenticated) return;

    setChatSocketHandlers({
      onNewMessage: (message) =>
        socketHandlersRef.current.handleIncomingMessage(message as ChatMessage),
      onMatchCreated: () => socketHandlersRef.current.handleMatchCreated(),
    });

    return () => clearChatSocketHandlers();
  }, [isAuthenticated, previewMode]);

  const messages = data?.messages;
  const threads = useMemo(
    () => (messages ? sortThreads(Object.entries(messages)) : []),
    [messages]
  );

  useEffect(() => {
    deepLinkAppliedRef.current = false;
  }, [deepLinkUserId]);

  useEffect(() => {
    if (!deepLinkUserId || !messages || deepLinkAppliedRef.current) return;

    const match = Object.entries(messages).find(
      ([key, thread]) =>
        String(key) === String(deepLinkUserId) ||
        String(thread.id) === String(deepLinkUserId)
    );

    if (!match) return;

    deepLinkAppliedRef.current = true;
    setSelectedUser(match[0]);
    setCurrViewMobile('ChatRoomGrid');
  }, [deepLinkUserId, messages]);

  const openThread = useCallback((key: string) => {
    setSelectedUser(key);
    setCurrViewMobile('ChatRoomGrid');
  }, []);

  const showList = currViewMobile === 'ChatPreview';
  const showRoom = currViewMobile === 'ChatRoomGrid';
  const selectedThread =
    selectedUser && messages ? messages[selectedUser] : undefined;

  return (
    <div className="Chat">
      {!isLoaded && (previewMode || isAuthenticated) && <ChatSkeleton />}

      {isLoaded && (previewMode || isAuthenticated) && messages && (
        <div className="Chat__panel">
          <section
            className={`Chat__list ${showList ? 'is-active' : 'is-hidden'}`}
            aria-label="Matches list"
          >
            <header className="Chat__header">
              <button
                type="button"
                className="Chat__back"
                aria-label="Back"
                onClick={() => navigate('/feed')}
              >
                <ArrowBackIosNewIcon sx={{ fontSize: 28 }} />
              </button>
              <h1 className="Chat__title">Matches</h1>
            </header>

            <MatchesStrip threads={threads} onSelect={openThread} />

            <div className="Chat__conversations">
              {threads.length === 0 ? (
                <p className="Chat__empty">
                  No chats yet — match with someone first.
                </p>
              ) : (
                threads.map(([key, thread]) => (
                  <ChatPreview
                    key={key}
                    userId={key}
                    user={thread}
                    justSent={justSent}
                    selectedUser={selectedThread}
                    setSelectedUser={setSelectedUser}
                    setCurrViewMobile={setCurrViewMobile}
                  />
                ))
              )}
            </div>
          </section>

          <section
            className={`Chat__room ${showRoom ? 'is-active' : 'is-hidden'}`}
            aria-label="Chat room"
          >
            {selectedThread ? (
              <>
                <button
                  type="button"
                  className="Chat__roomBack"
                  aria-label="Back to matches"
                  onClick={() => setCurrViewMobile('ChatPreview')}
                >
                  <ArrowBackIosNewIcon fontSize="small" />
                </button>
                <ChatRoom
                  user={selectedThread}
                  justSent={justSent}
                  setJustSent={setJustSent}
                  onMessageSent={previewMode ? undefined : handleOutgoingMessage}
                  onOlderMessagesLoaded={
                    previewMode ? undefined : handleOlderMessagesLoaded
                  }
                  messageLimit={CHAT_MESSAGE_LIMIT}
                  previewMode={previewMode}
                />
              </>
            ) : (
              <p className="Chat__empty Chat__empty--room">Select a chat</p>
            )}
          </section>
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
