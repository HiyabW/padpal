/**
 * @fileoverview Chats query fetcher and pure updaters that merge new, older or removed
 * threads into the cached chats payload.
 */

import { apiFetch } from '../../api/client';
import type { ChatMessage, ChatsResponse } from '../../types/chat';
import { getSortedMessages } from './threadHelpers';

export const CHAT_MESSAGE_LIMIT = 25;

/**
 * The other user in a direct message.
 * @param message - Chat message.
 * @param myId - Signed-in user's id.
 * @returns The partner's id.
 */
export function findPartnerId(message: ChatMessage, myId: string | undefined) {
  return String(message.from) === String(myId)
    ? String(message.to)
    : String(message.from);
}

/**
 * Key of a partner's thread in the chats map, matching either the key or the thread id.
 * @param messages - Chats map from the payload.
 * @param partnerId - Partner's id.
 * @returns The key, or undefined when there is no thread.
 */
function findChatKey(
  messages: NonNullable<ChatsResponse['messages']>,
  partnerId: string
): string | undefined {
  if (messages[partnerId] != null) return partnerId;
  return Object.keys(messages).find(
    (key) => String(messages[key].id) === String(partnerId)
  );
}

/**
 * Adds a page of older messages to a thread, skipping ones already loaded.
 * @param prevData - Cached chats payload.
 * @param partnerId - Partner whose thread was paged.
 * @param olderMessages - Older messages, newest first.
 * @param hasMore - Whether even older messages exist.
 * @returns The updated payload, or the same object when nothing changed.
 */
export function prependOlderMessagesToData(
  prevData: ChatsResponse | null,
  partnerId: string,
  olderMessages: ChatMessage[],
  hasMore: boolean
): ChatsResponse | null {
  if (!prevData?.messages) return prevData;

  const chatKey = findChatKey(prevData.messages, partnerId);
  if (!chatKey) return prevData;

  const chat = prevData.messages[chatKey];
  const existing = getSortedMessages(chat);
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

/**
 * Adds a new message to the front of its thread unless it is already there.
 * @param prevData - Cached chats payload.
 * @param message - New message.
 * @param myId - Signed-in user's id.
 * @returns The updated payload, or the same object when nothing changed.
 */
export function appendMessageToData(
  prevData: ChatsResponse | null,
  message: ChatMessage,
  myId: string | undefined
): ChatsResponse | null {
  if (!prevData?.messages) return prevData;

  const partnerId = findPartnerId(message, myId);
  const chatKey = findChatKey(prevData.messages, partnerId);
  if (!chatKey) return prevData;

  const chat = prevData.messages[chatKey];
  const existing = getSortedMessages(chat);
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

/**
 * Loads the chats payload with the first page of each thread.
 * @returns The chats payload.
 */
export async function fetchChats(): Promise<ChatsResponse> {
  const response = await apiFetch('/chat/getChats', {
    method: 'POST',
    body: JSON.stringify({ limit: CHAT_MESSAGE_LIMIT }),
  });
  return (await response.json()) as ChatsResponse;
}

/**
 * Drops a partner's thread, e.g. after unmatching.
 * @param prevData - Cached chats payload.
 * @param partnerId - Partner to remove.
 * @returns The updated payload, or the same object when the thread wasn't there.
 */
export function removeThreadFromData(
  prevData: ChatsResponse | null | undefined,
  partnerId: string
): ChatsResponse | null | undefined {
  if (!prevData?.messages) return prevData;
  const entries = Object.entries(prevData.messages).filter(
    ([key, thread]) =>
      String(key) !== partnerId && String(thread.id) !== partnerId
  );
  if (entries.length === Object.keys(prevData.messages).length) return prevData;
  return { ...prevData, messages: Object.fromEntries(entries) };
}
