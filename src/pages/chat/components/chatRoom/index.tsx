/**
 * @fileoverview Chat room: message list with day/time separators, scroll-up paging,
 * arrival animation and the composer.
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import './styles.css';
import { apiFetch } from '../../../../api/client';
import { useAuth } from '../../../../context/AuthContext';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import NorthRoundedIcon from '@mui/icons-material/NorthRounded';
import Settings from './components/settings';
import type { ChatMessage, ChatThread } from '../../../../types/chat';
import { getMessageText, getSortedMessages } from '../../threadHelpers';

const SCROLL_LOAD_THRESHOLD_PX = 80;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const HOUR_MS = 60 * 60 * 1000;

/**
 * Whether two dates fall on the same local calendar day.
 * @param a - First date.
 * @param b - Second date.
 * @returns True on the same day.
 */
function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

/**
 * Separator label: "Today", "Yesterday" or "Month DD" (with the year when it differs).
 * @param date - Message date.
 * @param today - Current date.
 * @returns The label.
 */
function dayLabel(date: Date, today: Date): string {
  if (isSameDay(date, today)) return 'Today';

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(date, yesterday)) return 'Yesterday';

  const fullMonth = MONTH_NAMES[date.getMonth()];
  const day = date.getDate().toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${fullMonth} ${day}${today.getFullYear() !== year ? `, ${year}` : ''}`;
}

/**
 * 12-hour time, e.g. "3:05 PM".
 * @param date - Message date.
 * @returns The time.
 */
function getFormattedTime(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = hours % 12 || 12;
  const formattedMinutes = minutes < 10 ? '0' + minutes : minutes;
  return `${formattedHours}:${formattedMinutes} ${ampm}`;
}

/**
 * Whether two messages are far enough apart to need a separator.
 * @param date1 - Previous separator time, if any.
 * @param date2 - Message time.
 * @returns True when there is no previous time or the gap is over an hour.
 */
function isOverAnHourApart(date1: Date | null, date2: Date): boolean {
  if (!date1) return true;
  return Math.abs(date1.getTime() - date2.getTime()) > HOUR_MS;
}

type ChatRoomProps = {
  user: ChatThread;
  justSent: string | null;
  setJustSent: React.Dispatch<React.SetStateAction<string | null>>;
  onBack: () => void;
  active?: boolean;
  onMessageSent?: (message: ChatMessage) => void;
  onOlderMessagesLoaded?: (
    partnerId: string,
    olderMessages: ChatMessage[],
    hasMore: boolean
  ) => void;
  messageLimit?: number;
  previewMode?: boolean;
};

/**
 * One conversation. Loads older messages near the top and keeps the scroll position.
 * @param props - Thread, send state, back handler, cache callbacks, page size and preview flag.
 * @returns The chat room.
 */
const ChatRoom = ({
  user,
  justSent,
  setJustSent,
  onBack,
  active = false,
  onMessageSent,
  onOlderMessagesLoaded,
  messageLimit = 25,
  previewMode = false,
}: ChatRoomProps) => {
  const { user: authUser } = useAuth();
  const currentUserId = authUser?.id;
  const [currMessage, setCurrMessage] = React.useState('');
  const [isLoadingOlder, setIsLoadingOlder] = React.useState(false);
  const currDate = useRef<Date | null>(null);
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const backRef = useRef<HTMLButtonElement | null>(null);
  const scrollRestoreRef = useRef<{
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);
  const loadingOlderRef = useRef(false);
  const needsInitialScrollRef = useRef(true);
  const previousUserIdRef = useRef<string | number | null>(null);
  const seenTailRef = useRef('');
  const [arrivingId, setArrivingId] = React.useState<string | null>(null);
  const sortedMessages = getSortedMessages(user);
  const displayMessages = [...sortedMessages].reverse();
  const hasMore = user.hasMore !== false;

  const today = new Date();

  const loadOlderMessages = useCallback(async () => {
    if (
      previewMode ||
      loadingOlderRef.current ||
      !hasMore ||
      sortedMessages.length === 0
    ) {
      return;
    }

    const oldestMessage = sortedMessages[sortedMessages.length - 1];
    if (!oldestMessage?.date) return;

    const container = messagesRef.current;
    if (!container) return;

    scrollRestoreRef.current = {
      scrollHeight: container.scrollHeight,
      scrollTop: container.scrollTop,
    };

    loadingOlderRef.current = true;
    setIsLoadingOlder(true);

    try {
      const response = await apiFetch('/chat/getMessages', {
        method: 'POST',
        body: JSON.stringify({
          partnerId: String(user.id),
          before: oldestMessage.date,
          limit: messageLimit,
        }),
      });
      const { messages, hasMore: nextHasMore } = await response.json();

      if (messages?.length) {
        onOlderMessagesLoaded?.(String(user.id), messages, nextHasMore);
      } else {
        scrollRestoreRef.current = null;
        onOlderMessagesLoaded?.(String(user.id), [], false);
      }
    } catch (err) {
      scrollRestoreRef.current = null;
      console.error(err);
    } finally {
      loadingOlderRef.current = false;
      setIsLoadingOlder(false);
    }
  }, [
    hasMore,
    messageLimit,
    onOlderMessagesLoaded,
    previewMode,
    sortedMessages,
    user.id,
  ]);

  const handleMessagesScroll = useCallback(() => {
    const container = messagesRef.current;
    if (
      !container ||
      loadingOlderRef.current ||
      !hasMore ||
      needsInitialScrollRef.current
    ) {
      return;
    }

    if (container.scrollTop <= SCROLL_LOAD_THRESHOLD_PX) {
      loadOlderMessages();
    }
  }, [hasMore, loadOlderMessages]);

  useEffect(() => {
    if (!active) return;
    backRef.current?.focus({ preventScroll: true });
  }, [active, user.id]);

  const newestMessage = displayMessages[displayMessages.length - 1];
  const newestId = newestMessage
    ? String(newestMessage._id || `idx-${displayMessages.length - 1}`)
    : '';
  const newestFrom =
    newestMessage?.from != null ? String(newestMessage.from) : '';
  const tailKey = `${user.id}:${displayMessages.length}:${newestId}:${justSent ?? ''}`;

  useLayoutEffect(() => {
    const isNewChat = previousUserIdRef.current !== user.id;
    if (isNewChat) {
      previousUserIdRef.current = user.id;
      currDate.current = null;
      scrollRestoreRef.current = null;
      loadingOlderRef.current = false;
      setIsLoadingOlder(false);
      needsInitialScrollRef.current = true;
      seenTailRef.current = '';
    }

    const container = messagesRef.current;
    if (!container || (displayMessages.length === 0 && !justSent)) return;

    if (scrollRestoreRef.current) {
      const { scrollHeight, scrollTop } = scrollRestoreRef.current;
      container.scrollTop = container.scrollHeight - scrollHeight + scrollTop;
      scrollRestoreRef.current = null;
      seenTailRef.current = tailKey;
      return;
    }

    if (needsInitialScrollRef.current) {
      container.scrollTop = container.scrollHeight;
      needsInitialScrollRef.current = false;
      seenTailRef.current = tailKey;
      return;
    }

    if (seenTailRef.current === tailKey) return;
    seenTailRef.current = tailKey;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = container.scrollHeight;
    if (!reduceMotion && typeof container.scrollTo === 'function') {
      container.scrollTo({ top, behavior: 'smooth' });
    } else {
      container.scrollTop = top;
    }

    const fromOther =
      !justSent && newestId && newestFrom !== String(currentUserId);
    setArrivingId(fromOther ? newestId : null);
  }, [
    currentUserId,
    displayMessages.length,
    justSent,
    newestFrom,
    newestId,
    tailKey,
    user.id,
  ]);

  /**
   * Updates the draft message.
   * @param e - Textarea change.
   */
  function handleInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setCurrMessage(e.target.value);
  }

  /**
   * Renders one message bubble, with a day/time separator when it starts a new hour.
   * @param message - Message text.
   * @param outgoingOrIncoming - Bubble side class.
   * @param date - Message time.
   * @param messageId - Message id, for the arrival animation.
   * @returns The separator (if any) and the bubble.
   */
  function createAndAddMessage(
    message: string | undefined,
    outgoingOrIncoming: string,
    date: Date,
    messageId: string
  ) {
    let dateIfOverHourApart: Date | null = null;

    if (!currDate.current) {
      currDate.current = date;
    }

    if (currDate.current && isOverAnHourApart(currDate.current, date)) {
      dateIfOverHourApart = date;
      currDate.current = date;
    }

    let dateObj = null;
    if (dateIfOverHourApart) {
      const dateDay = dayLabel(dateIfOverHourApart, today);
      const dateTime = getFormattedTime(dateIfOverHourApart);

      dateObj = (
        <div className="ChatRoomDiv__date">
          <p>
            {dateDay} {dateTime}
          </p>
        </div>
      );
    }

    const title = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return (
      <>
        {dateObj}
        <div
          className={`ChatRoomDiv__message ${outgoingOrIncoming}${
            arrivingId && messageId === arrivingId ? ' is-arriving' : ''
          }`}
          title={title}
        >
          <p>{message}</p>
        </div>
      </>
    );
  }

  /**
   * Sends the draft. Shows it at once and restores the draft if sending fails.
   */
  function sendMessage() {
    if (!currMessage.trim()) return;

    const text = currMessage;
    const now = new Date();
    setJustSent(text);
    setCurrMessage('');

    // Preview rooms have no API. Still show the outgoing bubble so the slide
    // can be checked locally.
    if (previewMode) return;

    apiFetch('/chat/sendMessage', {
      method: 'POST',
      body: JSON.stringify({
        to: user.id,
        message: text,
        date: now,
      }),
    })
      .then((response) => response.json())
      .then((savedMessage) => {
        onMessageSent?.(savedMessage);
      })
      .catch((err) => {
        setJustSent(null);
        setCurrMessage(text);
        console.error(err);
      });
  }

  /**
   * Sends on Enter; Shift+Enter adds a new line.
   * @param e - Key press.
   */
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="ChatRoomDiv">
      <header className="ChatRoomDiv__header">
        <button
          ref={backRef}
          type="button"
          className="ChatRoomDiv__back"
          aria-label="Back"
          onClick={onBack}
        >
          <ArrowBackIosNewRoundedIcon sx={{ fontSize: 'var(--pp-icon-md)' }} />
        </button>
        <div className="ChatRoomDiv__identity">
          <img
            src={user.pfp}
            alt={user?.name ? `${user.name} profile photo` : ''}
          />
          <h1>{user.name}</h1>
        </div>
        <Settings user={user} />
      </header>

      <div className="ChatRoomDiv__viewport">
        {isLoadingOlder && (
          <div className="ChatRoomDiv__loadingOlder" aria-live="polite">
            Loading…
          </div>
        )}

        <div
          className="ChatRoomDiv__messages"
          ref={messagesRef}
          onScroll={handleMessagesScroll}
        >
          {hasMore && (
            <div className="ChatRoomDiv__sentinel" aria-hidden="true" />
          )}

          {displayMessages.map((value: ChatMessage, messageIndex: number) => {
            const date = new Date(String(value.date ?? ''));
            const isFirstItem = messageIndex === 0;

            if (isFirstItem) {
              currDate.current = date;
            }

            return (
              <React.Fragment key={value._id || messageIndex}>
                {createAndAddMessage(
                  getMessageText(value),
                  String(currentUserId) === String(value.from)
                    ? 'outgoing'
                    : 'incoming',
                  date,
                  String(value._id || `idx-${messageIndex}`)
                )}
              </React.Fragment>
            );
          })}

          {justSent &&
            (displayMessages.length === 0
              ? true
              : isOverAnHourApart(currDate.current ?? null, new Date())) && (
              <div className="ChatRoomDiv__date">
                <p>Today {getFormattedTime(new Date())}</p>
              </div>
            )}
          {justSent && (
            <div className="ChatRoomDiv__message outgoing is-pending is-arriving">
              <p>{justSent}</p>
            </div>
          )}
        </div>
      </div>

      <form
        className="ChatRoomDiv__composer"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
      >
        <textarea
          className="ChatRoomDiv__input"
          aria-label="Message"
          placeholder="Message"
          value={currMessage}
          rows={1}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          className="ChatRoomDiv__send"
          aria-label="Send"
          disabled={!currMessage.trim()}
        >
          <NorthRoundedIcon sx={{ fontSize: 'var(--pp-icon-sm)' }} />
        </button>
      </form>
    </div>
  );
};

export default ChatRoom;
