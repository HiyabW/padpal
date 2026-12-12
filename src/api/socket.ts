import { io, type Socket } from 'socket.io-client';
import { apiFetch, baseURL } from './client';
import type { ChatSocketHandlers } from './types';
import {
  fetchChatsForPolling,
  startChatPoller,
  type ChatPoller,
} from './chatPolling';

const socketURLOverride = process.env.REACT_APP_SOCKET_URL || '';

let socket: Socket | null = null;
let poller: ChatPoller | null = null;
let isConnecting = false;
let handlers: ChatSocketHandlers = {
  onNewMessage: null,
  onMatchCreated: null,
};
/** App-shell unread hint — kept separate so Chat page handlers can still own message fan-in. */
let unreadHintHandler: ((payload: unknown) => void) | null = null;

function bindSocketEvents(): void {
  if (!socket) return;

  socket.off('new_message');
  socket.off('match_created');

  socket.on('new_message', emitNewMessage);

  if (handlers.onMatchCreated) {
    socket.on('match_created', handlers.onMatchCreated);
  }
}

function isVercelHost(url: string): boolean {
  try {
    return new URL(url).hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
}

/**
 * Vercel serverless cannot hold Socket.io connections, so the API skips initSocket there.
 * Returns null when no realtime host exists; chat then polls REST instead.
 */
export function resolveSocketURL(apiBaseURL: string, override: string): string | null {
  if (override === 'off') return null;
  if (override) return override;
  if (apiBaseURL.startsWith('/')) return null;
  if (isVercelHost(apiBaseURL)) return null;
  return apiBaseURL;
}

function emitNewMessage(payload: unknown): void {
  handlers.onNewMessage?.(payload);
  unreadHintHandler?.(payload);
}

function ensureChatPoller(): void {
  if (poller) {
    void poller.pollNow();
    return;
  }
  poller = startChatPoller({
    fetchChats: () => fetchChatsForPolling(apiFetch),
    onNewMessage: emitNewMessage,
    onNewThread: () => handlers.onMatchCreated?.(undefined),
  });
}

function createSocket(url: string): Socket {
  const shared = {
    withCredentials: true,
    transports: ['websocket', 'polling'] as ('websocket' | 'polling')[],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000,
    randomizationFactor: 0.5,
  };

  return io(url, shared);
}

export function ensureChatSocketConnected(): Socket | null {
  const socketURL = resolveSocketURL(baseURL, socketURLOverride);
  if (!socketURL) {
    ensureChatPoller();
    return null;
  }

  if (socket) {
    if (!socket.connected && !isConnecting) {
      isConnecting = true;
      socket.connect();
    }
    bindSocketEvents();
    return socket;
  }

  isConnecting = true;
  socket = createSocket(socketURL);

  socket.on('connect', () => {
    isConnecting = false;
  });

  socket.on('disconnect', () => {
    isConnecting = false;
  });

  socket.on('connect_error', () => {
    isConnecting = false;
  });

  bindSocketEvents();
  return socket;
}

export function setChatSocketHandlers({
  onNewMessage,
  onMatchCreated,
}: ChatSocketHandlers = {}): void {
  handlers.onNewMessage = onNewMessage || null;
  handlers.onMatchCreated = onMatchCreated || null;
  bindSocketEvents();
}

export function clearChatSocketHandlers(): void {
  handlers.onNewMessage = null;
  handlers.onMatchCreated = null;
  bindSocketEvents();
}

export function setChatUnreadHintHandler(
  onUnreadHint?: ((payload: unknown) => void) | null
): void {
  unreadHintHandler = onUnreadHint || null;
  bindSocketEvents();
}

export function clearChatUnreadHintHandler(): void {
  unreadHintHandler = null;
  if (socket) {
    bindSocketEvents();
  }
}

export function updateChatSocketAuth(): void {
  if (poller) void poller.pollNow();
  if (!socket) return;
  if (!socket.connected && !isConnecting) {
    socket.connect();
  }
}

export function destroyChatSocket(): void {
  handlers.onNewMessage = null;
  handlers.onMatchCreated = null;
  unreadHintHandler = null;

  if (poller) {
    poller.stop();
    poller = null;
  }

  if (socket) {
    socket.off('new_message');
    socket.off('match_created');
    socket.disconnect();
    socket = null;
  }

  isConnecting = false;
}

export function getChatSocket(): Socket | null {
  return socket;
}
