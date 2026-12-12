/**
 * @fileoverview One row in the chats inbox: photo, name, latest message, time and unread dot.
 */

import React from 'react';
import './styles.css';
import type { ChatThread } from '../../../../types/chat';
import {
  formatThreadTime,
  getLatestPreview,
  isThreadUnread,
} from '../../threadHelpers';

type ChatPreviewProps = {
  userId: string;
  user: ChatThread;
  selectedUser?: ChatThread;
  justSent: string | null;
  unread?: boolean;
  onOpen: (userId: string) => void;
};

/**
 * Inbox row that opens the thread on tap.
 * @param props - Thread, its key, selected thread, last sent text, unread flag and onOpen.
 * @returns The row.
 */
const ChatPreview = ({
  userId,
  user,
  selectedUser,
  justSent,
  unread = false,
  onOpen,
}: ChatPreviewProps) => {
  const preview =
    justSent && selectedUser && String(selectedUser.id) === String(user.id)
      ? justSent
      : getLatestPreview(user);
  const timeLabel = formatThreadTime(user);
  const showUnread = isThreadUnread(user, unread);

  return (
    <button
      type="button"
      className={`ChatPreview${showUnread ? ' is-unread' : ''}`}
      onClick={() => onOpen(userId)}
      aria-label={
        showUnread
          ? `${user?.name || 'Chat'}, unread`
          : user?.name || 'Open chat'
      }
    >
      <span className="ChatPreview__unread" aria-hidden="true">
        {showUnread ? <span className="ChatPreview__unreadDot" /> : null}
      </span>
      <img
        className="ChatPreview__avatar"
        src={user?.pfp}
        alt={user?.name ? `${user.name} profile photo` : ''}
      />
      <span className="ChatPreview__body">
        <span className="ChatPreview__row">
          <span className="ChatPreview__name">{user?.name}</span>
          {timeLabel ? (
            <span className="ChatPreview__time">{timeLabel}</span>
          ) : null}
        </span>
        <span className="ChatPreview__message">
          {preview ? preview : 'Start new chat!'}
        </span>
      </span>
    </button>
  );
};

export default ChatPreview;
