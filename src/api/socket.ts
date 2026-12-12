/**
 * @fileoverview Ably realtime client for chat: one connection per session, subscribed to the
 * user's `user:<id>` channel, fanning `new_message` and `match_created` events out to the
 * chat page, the app-shell unread hint and the query cache.
 */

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

/**
 * Requests an Ably token request from the API for the signed-in user.
 * @returns The token request Ably uses to authenticate.
 * @throws Error when the API refuses.
 */
export async function fetchRealtimeToken(): Promise<Ably.TokenRequest> {
  const response = await apiFetch('/auth/realtimeToken');
  if (!response.ok) {
    throw new Error(`realtimeToken ${response.status}`);
  }
  return (await response.json()) as Ably.TokenRequest;
}

/**
 * Routes an inbound Ably message to the registered handlers.
 * @param message - Message received on the user channel.
 */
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

/**
 * Subscribes once to the user's own channel after the connection knows its client id.
 * @param client - Connected Ably client.
 */
function subscribeUserChannel(client: Ably.Realtime): void {
  const clientId = client.auth.clientId;
  if (!clientId || channel) return;
  channel = client.channels.get(`user:${clientId}`);
  void channel.subscribe(onChannelMessage).catch((err: unknown) => {
    console.error('[realtime] subscribe failed:', err);
  });
}

/**
 * Creates the Ably client, authenticating through {@link fetchRealtimeToken}.
 * @returns The new client.
 */
function createRealtime(): Ably.Realtime {
  const client = new Ably.Realtime({
    /**
     * Supplies a fresh token request to Ably whenever it needs one.
     * @param _params - Ably token params (unused; the API decides the client id).
     * @param callback - Ably callback receiving the token request or an error.
     */
    authCallback: (_params, callback) => {
      fetchRealtimeToken()
        .then((tokenRequest) => callback(null, tokenRequest))
        .catch((err: Error) => callback(err.message, null));
    },
  });
  client.connection.on('connected', () => subscribeUserChannel(client));
  return client;
}

/**
 * Returns the realtime client, creating it or reconnecting a closed, failed or suspended one.
 * @returns The realtime client.
 */
export function ensureChatSocketConnected(): Ably.Realtime {
  if (!realtime) {
    realtime = createRealtime();
  } else if (['closed', 'failed', 'suspended'].includes(realtime.connection.state)) {
    realtime.connect();
  }
  return realtime;
}

/**
 * Registers the chat page's message and match handlers, replacing earlier ones.
 * @param handlers - Handlers to register; omitted ones are cleared.
 */
export function setChatSocketHandlers({
  onNewMessage,
  onMatchCreated,
}: ChatSocketHandlers = {}): void {
  handlers.onNewMessage = onNewMessage || null;
  handlers.onMatchCreated = onMatchCreated || null;
}

/**
 * Removes the chat page's handlers.
 */
export function clearChatSocketHandlers(): void {
  handlers.onNewMessage = null;
  handlers.onMatchCreated = null;
}

/**
 * Registers the app shell's unread-badge handler for new messages.
 * @param onUnreadHint - Handler, or null to clear.
 */
export function setChatUnreadHintHandler(
  onUnreadHint?: ((payload: unknown) => void) | null
): void {
  unreadHintHandler = onUnreadHint || null;
}

/**
 * Removes the unread-badge handler.
 */
export function clearChatUnreadHintHandler(): void {
  unreadHintHandler = null;
}

/**
 * Registers the handlers that write realtime events into the query cache.
 * @param handlers - Handlers to register; omitted ones are cleared.
 */
export function setRealtimeCacheHandlers({
  onNewMessage,
  onMatchCreated,
}: ChatSocketHandlers = {}): void {
  cacheHandlers = {
    onNewMessage: onNewMessage || null,
    onMatchCreated: onMatchCreated || null,
  };
}

/**
 * Re-authorizes the realtime connection after the API session refreshes.
 */
export function updateChatSocketAuth(): void {
  if (!realtime) return;
  if (realtime.connection.state === 'connected') {
    void realtime.auth.authorize().catch(() => undefined);
  } else {
    realtime.connect();
  }
}

/**
 * Clears all handlers, unsubscribes and closes the connection (used on sign-out).
 */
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
