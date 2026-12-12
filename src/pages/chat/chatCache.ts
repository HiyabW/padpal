import { apiFetch } from '../../api/client';
import type { ChatMessage, ChatThread, ChatsResponse } from '../../types/chat';

export const CHAT_MESSAGE_LIMIT = 25;

export function findPartnerId(message: ChatMessage, myId: string | undefined) {
  return String(message.from) === String(myId)
    ? String(message.to)
    : String(message.from);
}

export function prependOlderMessagesToData(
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

export function appendMessageToData(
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

export async function fetchChats(): Promise<ChatsResponse> {
  const response = await apiFetch('/chat/getChats', {
    method: 'POST',
    body: JSON.stringify({ limit: CHAT_MESSAGE_LIMIT }),
  });
  return (await response.json()) as ChatsResponse;
}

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
