import * as Ably from 'ably';
import { apiFetch } from './client';
import type { ChatSocketHandlers } from './types';

let realtime: Ably.Realtime | null = null;
let channel: Ably.RealtimeChannel | null = null;
let handlers: ChatSocketHandlers = {
  onNewMessage: null,
  onMatchCreated: null,
};
/** App-shell unread hint — kept separate so Chat page handlers can still own message fan-in. */
let unreadHintHandler: ((payload: unknown) => void) | null = null;
/** App-shell query cache writer, active on every tab. */
let cacheHandlers: ChatSocketHandlers = {
  onNewMessage: null,
  onMatchCreated: null,
};

export async function fetchRealtimeToken(): Promise<Ably.TokenRequest> {
  const response = await apiFetch('/auth/realtimeToken');
  if (!response.ok) {
    throw new Error(`realtimeToken ${response.status}`);
  }
  return (await response.json()) as Ably.TokenRequest;
}

function onChannelMessage(message: Ably.InboundMessage): void {
  if (message.name === 'new_message') {
    cacheHandlers.onNewMessage?.(message.data);
    handlers.onNewMessage?.(message.data);
    unreadHintHandler?.(message.data);
  } else if (message.name === 'match_created') {
    cacheHandlers.onMatchCreated?.(message.data);
    handlers.onMatchCreated?.(message.data);
  }
}

function subscribeUserChannel(client: Ably.Realtime): void {
  const clientId = client.auth.clientId;
  if (!clientId || channel) return;
  channel = client.channels.get(`user:${clientId}`);
  void channel.subscribe(onChannelMessage).catch((err: unknown) => {
    console.error('[realtime] subscribe failed:', err);
  });
}

function createRealtime(): Ably.Realtime {
  const client = new Ably.Realtime({
    authCallback: (_params, callback) => {
      fetchRealtimeToken()
        .then((tokenRequest) => callback(null, tokenRequest))
        .catch((err: Error) => callback(err.message, null));
    },
  });
  client.connection.on('connected', () => subscribeUserChannel(client));
  return client;
}

export function ensureChatSocketConnected(): Ably.Realtime {
  if (!realtime) {
    realtime = createRealtime();
  } else if (['closed', 'failed', 'suspended'].includes(realtime.connection.state)) {
    realtime.connect();
  }
  return realtime;
}

export function setChatSocketHandlers({
  onNewMessage,
  onMatchCreated,
}: ChatSocketHandlers = {}): void {
  handlers.onNewMessage = onNewMessage || null;
  handlers.onMatchCreated = onMatchCreated || null;
}

export function clearChatSocketHandlers(): void {
  handlers.onNewMessage = null;
  handlers.onMatchCreated = null;
}

export function setChatUnreadHintHandler(
  onUnreadHint?: ((payload: unknown) => void) | null
): void {
  unreadHintHandler = onUnreadHint || null;
}

export function clearChatUnreadHintHandler(): void {
  unreadHintHandler = null;
}

export function setRealtimeCacheHandlers({
  onNewMessage,
  onMatchCreated,
}: ChatSocketHandlers = {}): void {
  cacheHandlers = {
    onNewMessage: onNewMessage || null,
    onMatchCreated: onMatchCreated || null,
  };
}

export function updateChatSocketAuth(): void {
  if (!realtime) return;
  if (realtime.connection.state === 'connected') {
    void realtime.auth.authorize().catch(() => undefined);
  } else {
    realtime.connect();
  }
}

export function destroyChatSocket(): void {
  handlers.onNewMessage = null;
  handlers.onMatchCreated = null;
  unreadHintHandler = null;
  cacheHandlers = { onNewMessage: null, onMatchCreated: null };

  if (channel) {
    channel.unsubscribe();
    channel = null;
  }
  if (realtime) {
    realtime.close();
    realtime = null;
  }
}
