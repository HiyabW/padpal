import {
  diffChats,
  fetchChatsForPolling,
  snapshotChats,
  startChatPoller,
} from './chatPolling';
import type { ChatsResponse } from '../types/chat';

function payload(
  threads: Record<string, Array<{ _id: string; date: string }>>,
  groups: Array<{ id: string; sortedMessages: Array<{ _id: string; date: string }> }> = []
): ChatsResponse {
  const messages: ChatsResponse['messages'] = {};
  Object.entries(threads).forEach(([key, sortedMessages]) => {
    messages[key] = { id: key, sortedMessages };
  });
  return { messages, groups };
}

describe('diffChats', () => {
  it('returns unseen messages oldest first and flags new threads', () => {
    const before = payload({ a: [{ _id: 'm1', date: '2026-12-01T00:00:00Z' }] });
    const after = payload(
      {
        a: [
          { _id: 'm3', date: '2026-12-01T00:02:00Z' },
          { _id: 'm2', date: '2026-12-01T00:01:00Z' },
          { _id: 'm1', date: '2026-12-01T00:00:00Z' },
        ],
        b: [],
      },
      [{ id: 'g1', sortedMessages: [{ _id: 'g-m1', date: '2026-12-01T00:03:00Z' }] }]
    );

    const diff = diffChats(snapshotChats(before), snapshotChats(after), after);

    expect(diff.newMessages.map((m) => m._id)).toEqual(['m2', 'm3', 'g-m1']);
    expect(diff.hasNewThread).toBe(true);
  });

  it('reports nothing when the payload is unchanged', () => {
    const same = payload({ a: [{ _id: 'm1', date: '2026-12-01T00:00:00Z' }] });
    const diff = diffChats(snapshotChats(same), snapshotChats(same), same);
    expect(diff).toEqual({ newMessages: [], hasNewThread: false });
  });
});

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
}

async function tick(ms: number): Promise<void> {
  await flush();
  jest.advanceTimersByTime(ms);
  await flush();
}

describe('startChatPoller', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('uses the first poll as a baseline and emits later messages', async () => {
    const first = payload({ a: [{ _id: 'm1', date: '2026-12-01T00:00:00Z' }] });
    const second = payload({
      a: [
        { _id: 'm2', date: '2026-12-01T00:01:00Z' },
        { _id: 'm1', date: '2026-12-01T00:00:00Z' },
      ],
    });
    const fetchChats = jest
      .fn()
      .mockResolvedValueOnce(first)
      .mockResolvedValue(second);
    const onNewMessage = jest.fn();
    const onNewThread = jest.fn();

    const poller = startChatPoller({ fetchChats, onNewMessage, onNewThread, intervalMs: 1000 });
    await flush();
    expect(onNewMessage).not.toHaveBeenCalled();

    await tick(1000);
    expect(onNewMessage).toHaveBeenCalledTimes(1);
    expect(onNewMessage.mock.calls[0][0]._id).toBe('m2');
    expect(onNewThread).not.toHaveBeenCalled();

    poller.stop();
    const callsAtStop = fetchChats.mock.calls.length;
    await tick(5000);
    expect(fetchChats).toHaveBeenCalledTimes(callsAtStop);
  });

  it('keeps polling after a failed request', async () => {
    const fetchChats = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(payload({}));
    const poller = startChatPoller({
      fetchChats,
      onNewMessage: jest.fn(),
      onNewThread: jest.fn(),
      intervalMs: 1000,
    });
    await tick(1000);
    expect(fetchChats.mock.calls.length).toBeGreaterThanOrEqual(2);
    poller.stop();
  });
});

describe('fetchChatsForPolling', () => {
  it('posts to getChats and throws on a failed response', async () => {
    const apiFetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ messages: {} }) })
      .mockResolvedValueOnce({ ok: false, status: 500 });

    await expect(fetchChatsForPolling(apiFetch)).resolves.toEqual({ messages: {} });
    expect(apiFetch).toHaveBeenCalledWith('/chat/getChats', expect.objectContaining({ method: 'POST' }));
    await expect(fetchChatsForPolling(apiFetch)).rejects.toThrow('getChats 500');
  });
});
