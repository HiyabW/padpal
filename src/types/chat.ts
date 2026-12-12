/**
 * @fileoverview Chat message and thread shapes returned by the chat API.
 */

export type ChatMessage = {
  _id?: string;
  from?: string | number;
  to?: string | number;
  /** Legacy API field used by chat list/room. */
  message?: string;
  text?: string;
  date?: string | Date;
  [key: string]: unknown;
};

export type ChatThread = {
  id: string | number;
  name?: string;
  pfp?: string;
  sortedMessages?: ChatMessage[] | Record<string, ChatMessage>;
  hasMore?: boolean;
  /** From KAN-102 API when available. */
  hasUnread?: boolean;
  unreadCount?: number;
  [key: string]: unknown;
};

export type ChatsResponse = {
  messages?: Record<string, ChatThread>;
  [key: string]: unknown;
};