import * as Ably from 'ably';
import {
  destroyChatSocket,
  ensureChatSocketConnected,
  fetchRealtimeToken,
  setChatSocketHandlers,
  setChatUnreadHintHandler,
} from './socket';

jest.mock('./client', () => ({ apiFetch: jest.fn() }));
jest.mock('ably', () => ({ Realtime: jest.fn() }));

const { apiFetch } = jest.requireMock('./client') as { apiFetch: jest.Mock };
const RealtimeMock = Ably.Realtime as unknown as jest.Mock;

type Listener = (message: { name: string; data: unknown }) => void;

function fakeRealtime() {
  let onConnected: (() => void) | null = null;
  let listener: Listener | null = null;
  const channels = {
    get: jest.fn(() => ({
      subscribe: jest.fn((cb: Listener) => {
        listener = cb;
        return Promise.resolve();
      }),
      unsubscribe: jest.fn(),
    })),
  };
  const instance = {
    auth: { clientId: 'u1', authorize: jest.fn() },
    connection: {
      state: 'initialized',
      on: jest.fn((event: string, cb: () => void) => {
        if (event === 'connected') onConnected = cb;
      }),
    },
    channels,
    connect: jest.fn(),
    close: jest.fn(),
  };
  return {
    instance,
    connect: () => onConnected?.(),
    deliver: (name: string, data: unknown) => listener?.({ name, data }),
  };
}

describe('chat realtime', () => {
  afterEach(() => destroyChatSocket());

  it('subscribes to the signed-in user channel and routes events', () => {
    const fake = fakeRealtime();
    RealtimeMock.mockImplementation(() => fake.instance);
    const onNewMessage = jest.fn();
    const onMatchCreated = jest.fn();
    const onUnread = jest.fn();

    ensureChatSocketConnected();
    setChatSocketHandlers({ onNewMessage, onMatchCreated });
    setChatUnreadHintHandler(onUnread);
    fake.connect();

    expect(fake.instance.channels.get).toHaveBeenCalledWith('user:u1');
    fake.deliver('new_message', { _id: 'm1' });
    fake.deliver('match_created', { matchedUserId: 'u2' });

    expect(onNewMessage).toHaveBeenCalledWith({ _id: 'm1' });
    expect(onUnread).toHaveBeenCalledWith({ _id: 'm1' });
    expect(onMatchCreated).toHaveBeenCalledWith({ matchedUserId: 'u2' });
  });

  it('closes the connection on destroy', () => {
    const fake = fakeRealtime();
    RealtimeMock.mockImplementation(() => fake.instance);
    ensureChatSocketConnected();
    destroyChatSocket();
    expect(fake.instance.close).toHaveBeenCalled();
  });
});

describe('fetchRealtimeToken', () => {
  it('returns the token request and throws on failure', async () => {
    apiFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ keyName: 'k' }) });
    await expect(fetchRealtimeToken()).resolves.toEqual({ keyName: 'k' });
    expect(apiFetch).toHaveBeenCalledWith('/auth/realtimeToken');

    apiFetch.mockResolvedValueOnce({ ok: false, status: 503 });
    await expect(fetchRealtimeToken()).rejects.toThrow('realtimeToken 503');
  });
});
