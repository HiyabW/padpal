import { io, type Socket } from 'socket.io-client';
import { apiFetch, baseURL } from './client';
import type { ChatSocketHandlers } from './types';

// Vercel can't hold WebSockets, so production points this at the dedicated Socket.io host.
const socketURL = process.env.REACT_APP_SOCKET_URL || baseURL;

type SocketAuth = { token?: string };

export async function fetchSocketAuth(): Promise<SocketAuth> {
  try {
    const response = await apiFetch('/auth/socketToken');
    if (!response.ok) return {};
    const body = (await response.json()) as SocketAuth;
    return body.token ? { token: body.token } : {};
  } catch {
    return {};
  }
}

let socket: Socket | null = null;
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

  socket.on('new_message', (payload: unknown) => {
    handlers.onNewMessage?.(payload);
    unreadHintHandler?.(payload);
  });

  if (handlers.onMatchCreated) {
    socket.on('match_created', handlers.onMatchCreated);
  }
}

function createSocket(): Socket {
  const shared = {
    withCredentials: true,
    transports: ['websocket', 'polling'] as ('websocket' | 'polling')[],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000,
    randomizationFactor: 0.5,
    // A fresh short-lived token on every (re)connect; the socket host can't see the web app's cookies.
    auth: (cb: (data: SocketAuth) => void) => {
      void fetchSocketAuth().then(cb);
    },
  };

  // socket.io treats a string starting with "/" as a namespace, so use `path` instead.
  if (socketURL.startsWith('/')) {
    return io({
      ...shared,
      path: `${socketURL}/socket.io`,
    });
  }

  return io(socketURL, shared);
}

export function ensureChatSocketConnected(): Socket {
  if (socket) {
    if (!socket.connected && !isConnecting) {
      isConnecting = true;
      socket.connect();
    }
    bindSocketEvents();
    return socket;
  }

  isConnecting = true;
  socket = createSocket();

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
  if (!socket) return;
  if (!socket.connected && !isConnecting) {
    socket.connect();
  }
}

export function destroyChatSocket(): void {
  handlers.onNewMessage = null;
  handlers.onMatchCreated = null;
  unreadHintHandler = null;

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
