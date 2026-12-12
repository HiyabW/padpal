import type { ChatMessage, ChatsResponse } from '../types/chat';

export const CHAT_POLL_INTERVAL_MS = 5000;
const CHAT_POLL_MESSAGE_LIMIT = 25;

type PolledThread = {
  sortedMessages?: ChatMessage[] | Record<string, ChatMessage>;
};

export type ChatsSnapshot = {
  threadKeys: Set<string>;
  messageIds: Set<string>;
};

export type ChatsDiff = {
  newMessages: ChatMessage[];
  hasNewThread: boolean;
};

function listMessages(thread: PolledThread | undefined): ChatMessage[] {
  if (!thread?.sortedMessages) return [];
  return Array.isArray(thread.sortedMessages)
    ? thread.sortedMessages
    : Object.values(thread.sortedMessages);
}

function collectThreads(payload: ChatsResponse): Array<[string, PolledThread]> {
  const direct = Object.entries(payload.messages || {});
  const groups = Array.isArray(payload.groups)
    ? (payload.groups as Array<PolledThread & { id?: unknown }>).map(
        (group): [string, PolledThread] => [`group:${String(group.id)}`, group]
      )
    : [];
  return [...direct, ...groups];
}

export function snapshotChats(payload: ChatsResponse): ChatsSnapshot {
  const threadKeys = new Set<string>();
  const messageIds = new Set<string>();
  for (const [key, thread] of collectThreads(payload)) {
    threadKeys.add(key);
    for (const message of listMessages(thread)) {
      if (message._id != null) messageIds.add(String(message._id));
    }
  }
  return { threadKeys, messageIds };
}

/** New messages come back oldest first so newest-first lists stay ordered when prepended. */
export function diffChats(previous: ChatsSnapshot, next: ChatsSnapshot, payload: ChatsResponse): ChatsDiff {
  const newMessages: ChatMessage[] = [];
  for (const [, thread] of collectThreads(payload)) {
    for (const message of listMessages(thread)) {
      if (message._id == null) continue;
      if (!previous.messageIds.has(String(message._id))) newMessages.push(message);
    }
  }
  newMessages.sort(
    (a, b) => new Date(a.date as string).getTime() - new Date(b.date as string).getTime()
  );

  let hasNewThread = false;
  next.threadKeys.forEach((key) => {
    if (!previous.threadKeys.has(key)) hasNewThread = true;
  });

  return { newMessages, hasNewThread };
}

export type ChatPollerOptions = {
  fetchChats: () => Promise<ChatsResponse>;
  onNewMessage: (message: ChatMessage) => void;
  onNewThread: () => void;
  intervalMs?: number;
};

export type ChatPoller = {
  stop: () => void;
  pollNow: () => Promise<void>;
};

export function startChatPoller({
  fetchChats,
  onNewMessage,
  onNewThread,
  intervalMs = CHAT_POLL_INTERVAL_MS,
}: ChatPollerOptions): ChatPoller {
  let snapshot: ChatsSnapshot | null = null;
  let stopped = false;
  let inFlight = false;

  const isHidden = () =>
    typeof document !== 'undefined' && document.visibilityState === 'hidden';

  async function pollNow(): Promise<void> {
    if (stopped || inFlight || isHidden()) return;
    inFlight = true;
    try {
      const payload = await fetchChats();
      if (stopped || !payload || typeof payload !== 'object') return;
      const next = snapshotChats(payload);
      if (snapshot) {
        const { newMessages, hasNewThread } = diffChats(snapshot, next, payload);
        newMessages.forEach(onNewMessage);
        if (hasNewThread) onNewThread();
      }
      snapshot = next;
    } catch {
      /* next tick retries */
    } finally {
      inFlight = false;
    }
  }

  const timer = setInterval(() => {
    void pollNow();
  }, intervalMs);

  const onVisibility = () => {
    if (!isHidden()) void pollNow();
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  void pollNow();

  return {
    pollNow,
    stop: () => {
      stopped = true;
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    },
  };
}

export async function fetchChatsForPolling(
  apiFetch: (path: string, options?: RequestInit) => Promise<Response>
): Promise<ChatsResponse> {
  const response = await apiFetch('/chat/getChats', {
    method: 'POST',
    body: JSON.stringify({ limit: CHAT_POLL_MESSAGE_LIMIT }),
  });
  if (!response.ok) throw new Error(`getChats ${response.status}`);
  return (await response.json()) as ChatsResponse;
}
