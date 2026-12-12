import React from 'react';
import { renderHook } from '@testing-library/react';
import { useQueryCacheSync } from './useQueryCacheSync';
import { queryKeys } from '../api/queryClient';
import { createTestQueryClient, QueryWrapper } from '../testUtils/queryWrapper';
import type { ChatsResponse } from '../types/chat';

let captured: {
  onNewMessage?: ((payload: unknown) => void) | null;
  onMatchCreated?: ((payload: unknown) => void) | null;
} = {};

jest.mock('../api/socket', () => ({
  setRealtimeCacheHandlers: (handlers: typeof captured) => {
    captured = handlers;
  },
}));

jest.mock('../api/client', () => ({ apiFetch: jest.fn(() => new Promise(() => {})) }));

const chats: ChatsResponse = {
  messages: {
    'peer-1': {
      id: 'peer-1',
      name: 'Jordan',
      sortedMessages: [{ _id: 'm1', from: 'peer-1', to: 'me', message: 'hi' }],
    },
  },
};

function setup() {
  const client = createTestQueryClient();
  client.setQueryData(queryKeys.chats('me'), chats);
  renderHook(() => useQueryCacheSync('me'), {
    wrapper: ({ children }) => <QueryWrapper client={client}>{children}</QueryWrapper>,
  });
  return client;
}

describe('useQueryCacheSync (KAN-168)', () => {
  test('writes a realtime message into the cached thread', () => {
    const client = setup();
    captured.onNewMessage?.({ _id: 'm2', from: 'peer-1', to: 'me', message: 'yo' });
    const thread = client.getQueryData<ChatsResponse>(queryKeys.chats('me'))!.messages!['peer-1'];
    expect((thread.sortedMessages as Array<{ _id: string }>).map((m) => m._id)).toEqual(['m2', 'm1']);
    expect(client.getQueryState(queryKeys.chats('me'))?.isInvalidated).toBe(false);
  });

  test('refetches chats when a message arrives for a thread not in the cache', () => {
    const client = setup();
    captured.onNewMessage?.({ _id: 'm9', from: 'peer-2', to: 'me', message: 'new' });
    expect(client.getQueryState(queryKeys.chats('me'))?.isInvalidated).toBe(true);
  });

  test('refetches chats on a new match', () => {
    const client = setup();
    captured.onMatchCreated?.({});
    expect(client.getQueryState(queryKeys.chats('me'))?.isInvalidated).toBe(true);
  });
});
