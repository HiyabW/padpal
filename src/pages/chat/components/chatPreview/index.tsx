import React from 'react';
import './styles.css';
import type { ChatThread } from '../../../../types/chat';
import { formatThreadTime, getLatestPreview } from '../../threadHelpers';

type ChatPreviewProps = {
  userId: string;
  user: ChatThread;
  selectedUser?: ChatThread;
  justSent: string | null;
  setSelectedUser: React.Dispatch<React.SetStateAction<string | false>>;
  setCurrViewMobile: React.Dispatch<React.SetStateAction<string>>;
};

const ChatPreview = ({
  userId,
  user,
  selectedUser,
  justSent,
  setSelectedUser,
  setCurrViewMobile,
}: ChatPreviewProps) => {
  const handleClick = () => {
    setSelectedUser(userId);
    setCurrViewMobile('ChatRoomGrid');
  };

  const preview =
    justSent && selectedUser && String(selectedUser.id) === String(user.id)
      ? justSent
      : getLatestPreview(user);
  const timeLabel = formatThreadTime(user);

  return (
    <button type="button" className="ChatPreview" onClick={handleClick}>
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
