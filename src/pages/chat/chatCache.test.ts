import {
  appendMessageToData,
  findPartnerId,
  prependOlderMessagesToData,
  removeThreadFromData,
} from './chatCache';
import { getSortedMessages } from './threadHelpers';
import type { ChatMessage, ChatsResponse } from '../../types/chat';

function message(id: string, from: string, to: string, date: string): ChatMessage {
  return { _id: id, from, to, message: `msg ${id}`, date };
}

function chats(): ChatsResponse {
  return {
    messages: {
      sam: {
        id: 'u2',
        name: 'Sam',
        pfp: '',
        sortedMessages: [message('m2', 'u2', 'me', '2026-12-09T20:00:00Z')],
        hasMore: true,
      },
    },
  };
}

describe('chatCache', () => {
  test('findPartnerId returns the other side of a message', () => {
    expect(findPartnerId(message('m', 'me', 'u2', ''), 'me')).toBe('u2');
    expect(findPartnerId(message('m', 'u2', 'me', ''), 'me')).toBe('u2');
  });

  test('appendMessageToData adds a new message to the thread found by partner id', () => {
    // Arrange
    const incoming = message('m3', 'me', 'u2', '2026-12-09T21:00:00Z');

    // Act
    const next = appendMessageToData(chats(), incoming, 'me');

    // Assert
    expect(getSortedMessages(next!.messages!.sam).map((m) => m._id)).toEqual(['m3', 'm2']);
  });

  test('appendMessageToData keeps the same object for duplicates and unknown threads', () => {
    const data = chats();
    expect(appendMessageToData(data, message('m2', 'u2', 'me', ''), 'me')).toBe(data);
    expect(appendMessageToData(data, message('m9', 'nobody', 'me', ''), 'me')).toBe(data);
    expect(appendMessageToData(null, message('m9', 'u2', 'me', ''), 'me')).toBeNull();
  });

  test('prependOlderMessagesToData appends only unseen older messages and updates hasMore', () => {
    // Arrange
    const older = [
      message('m2', 'u2', 'me', '2026-12-09T20:00:00Z'),
      message('m1', 'me', 'u2', '2026-12-09T19:00:00Z'),
    ];

    // Act
    const next = prependOlderMessagesToData(chats(), 'u2', older, false);

    // Assert
    expect(getSortedMessages(next!.messages!.sam).map((m) => m._id)).toEqual(['m2', 'm1']);
    expect(next?.messages?.sam.hasMore).toBe(false);
  });

  test('prependOlderMessagesToData is a no-op when nothing changed', () => {
    const data = chats();
    expect(
      prependOlderMessagesToData(data, 'sam', [message('m2', 'u2', 'me', '')], true)
    ).toBe(data);
  });

  test('removeThreadFromData drops a thread by key or by id', () => {
    expect(removeThreadFromData(chats(), 'u2')?.messages).toEqual({});
    expect(removeThreadFromData(chats(), 'sam')?.messages).toEqual({});
    const data = chats();
    expect(removeThreadFromData(data, 'nobody')).toBe(data);
  });
});
