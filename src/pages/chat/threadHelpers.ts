/**
 * @fileoverview Pure helpers for chat threads: message order, previews, unread state,
 * search and list timestamps.
 */

import type { ChatMessage, ChatThread } from '../../types/chat';

/**
 * A thread's messages as an array, newest first.
 * @param thread - Chat thread.
 * @returns The messages.
 */
export function getSortedMessages(thread: ChatThread): ChatMessage[] {
  if (Array.isArray(thread.sortedMessages)) {
    return thread.sortedMessages;
  }
  return Object.values(thread.sortedMessages || {});
}

/**
 * Text of a message, from either `message` or the legacy `text` field.
 * @param entry - Chat message.
 * @returns The text, or an empty string.
 */
export function getMessageText(entry: ChatMessage | undefined): string {
  if (!entry) return '';
  if (typeof entry.message === 'string') return entry.message;
  if (typeof entry.text === 'string') return entry.text;
  return '';
}

/**
 * Text of the newest message in a thread.
 * @param thread - Chat thread.
 * @returns The preview text.
 */
export function getLatestPreview(thread: ChatThread): string {
  const messages = getSortedMessages(thread);
  return getMessageText(messages[0]);
}

/**
 * Time of the newest message in a thread.
 * @param thread - Chat thread.
 * @returns Epoch ms, or 0 when there are no messages.
 */
export function getLatestTimestamp(thread: ChatThread): number {
  const messages = getSortedMessages(thread);
  const raw = messages[0]?.date;
  if (!raw) return 0;
  const ms = new Date(String(raw)).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Orders threads by newest message first.
 * @param entries - Thread entries as [key, thread].
 * @returns A new sorted array.
 */
export function sortThreads(
  entries: Array<[string, ChatThread]>
): Array<[string, ChatThread]> {
  return [...entries].sort(
    (a, b) => getLatestTimestamp(b[1]) - getLatestTimestamp(a[1])
  );
}

/**
 * Match with no usable message yet; belongs in the new-matches strip, not the inbox list.
 * @param thread - Chat thread.
 * @returns True for a new match.
 */
export function isNewMatchThread(thread: ChatThread): boolean {
  return !getLatestPreview(thread).trim();
}

/**
 * Inbox rows with messages only (new matches stay in the strip).
 * @param thread - Chat thread.
 * @returns True when the thread belongs in the inbox.
 */
export function isInboxThread(thread: ChatThread): boolean {
  return !isNewMatchThread(thread);
}

/**
 * Prefers the API unread fields (KAN-102), falling back to an explicit client override.
 * @param thread - Chat thread.
 * @param clientUnread - Client-side unread flag.
 * @returns Whether to show the thread as unread.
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

/**
 * Case-insensitive name match for Matches search.
 * @param thread - Chat thread.
 * @param query - Search text.
 * @returns True when the name contains the query, or the query is blank.
 */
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

/**
 * List timestamp for a thread: a time today, "Yesterday", or a short date.
 * @param thread - Chat thread.
 * @param nowMs - Current time in epoch ms.
 * @returns The label, or an empty string when there are no messages.
 */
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
