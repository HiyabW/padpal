import type { ChatMessage, ChatThread } from '../../types/chat';

export function getSortedMessages(thread: ChatThread): ChatMessage[] {
  if (Array.isArray(thread.sortedMessages)) {
    return thread.sortedMessages;
  }
  return Object.values(thread.sortedMessages || {});
}

export function getMessageText(entry: ChatMessage | undefined): string {
  if (!entry) return '';
  if (typeof entry.message === 'string') return entry.message;
  if (typeof entry.text === 'string') return entry.text;
  return '';
}

export function getLatestPreview(thread: ChatThread): string {
  const messages = getSortedMessages(thread);
  return getMessageText(messages[0]);
}

export function getLatestTimestamp(thread: ChatThread): number {
  const messages = getSortedMessages(thread);
  const raw = messages[0]?.date;
  if (!raw) return 0;
  const ms = new Date(String(raw)).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

export function sortThreads(
  entries: Array<[string, ChatThread]>
): Array<[string, ChatThread]> {
  return [...entries].sort(
    (a, b) => getLatestTimestamp(b[1]) - getLatestTimestamp(a[1])
  );
}

/** Match with no usable message yet — belongs in the new-matches strip, not the inbox list. */
export function isNewMatchThread(thread: ChatThread): boolean {
  return !getLatestPreview(thread).trim();
}

/** Inbox rows with messages only (New Matches stay in the strip). */
export function isInboxThread(thread: ChatThread): boolean {
  return !isNewMatchThread(thread);
}

/**
 * Prefer API unread fields (KAN-102). Fallback to explicit client override.
 */
export function isThreadUnread(
  thread: ChatThread,
  clientUnread = false
): boolean {
  if (isNewMatchThread(thread)) return false;
  if (typeof thread.hasUnread === 'boolean') return thread.hasUnread;
  if (typeof thread.unreadCount === 'number') return thread.unreadCount > 0;
  return clientUnread;
}

/** Case-insensitive name match for Matches search. */
export function threadMatchesQuery(
  thread: ChatThread,
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return String(thread.name ?? '')
    .toLowerCase()
    .includes(q);
}

export function formatThreadTime(thread: ChatThread, nowMs = Date.now()): string {
  const ms = getLatestTimestamp(thread);
  if (!ms) return '';

  const date = new Date(ms);
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (ms >= startOfToday.getTime()) {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  if (ms >= startOfYesterday.getTime()) {
    return 'Yesterday';
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}
