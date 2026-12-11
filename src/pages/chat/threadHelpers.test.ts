import {
  formatThreadTime,
  getLatestPreview,
  getMessageText,
  isInboxThread,
  isNewMatchThread,
  isThreadUnread,
  sortThreads,
  threadMatchesQuery,
} from './threadHelpers';
import type { ChatThread } from '../../types/chat';

describe('threadHelpers', () => {
  it('reads message or text from a chat entry', () => {
    expect(getMessageText({ message: 'hello' })).toBe('hello');
    expect(getMessageText({ text: 'hi' })).toBe('hi');
    expect(getMessageText(undefined)).toBe('');
  });

  it('returns the latest preview string', () => {
    const thread: ChatThread = {
      id: '1',
      sortedMessages: [{ _id: 'a', message: 'latest' }, { _id: 'b', message: 'older' }],
    };
    expect(getLatestPreview(thread)).toBe('latest');
  });

  it('sorts threads by newest message first', () => {
    const older: ChatThread = {
      id: 'older',
      sortedMessages: [{ date: '2026-01-01T00:00:00.000Z', message: 'a' }],
    };
    const newer: ChatThread = {
      id: 'newer',
      sortedMessages: [{ date: '2026-06-01T00:00:00.000Z', message: 'b' }],
    };
    const sorted = sortThreads([
      ['older', older],
      ['newer', newer],
    ]);
    expect(sorted.map(([key]) => key)).toEqual(['newer', 'older']);
  });

  it('treats empty previews as new matches', () => {
    expect(isNewMatchThread({ id: '1', sortedMessages: [] })).toBe(true);
    expect(
      isNewMatchThread({
        id: '2',
        sortedMessages: [{ message: 'hey' }],
      })
    ).toBe(false);
  });

  it('keeps messaged threads in the inbox and respects unread flags', () => {
    const messaged = {
      id: '2',
      sortedMessages: [{ message: 'hey' }],
    };
    expect(isInboxThread(messaged)).toBe(true);
    expect(isInboxThread({ id: '1', sortedMessages: [] })).toBe(false);
    expect(isThreadUnread({ ...messaged, hasUnread: true })).toBe(true);
    expect(isThreadUnread({ ...messaged, unreadCount: 2 })).toBe(true);
    expect(isThreadUnread(messaged, true)).toBe(true);
    expect(isThreadUnread(messaged, false)).toBe(false);
    expect(
      isThreadUnread({ id: '1', sortedMessages: [], hasUnread: true })
    ).toBe(false);
  });

  it('filters threads by name query', () => {
    expect(threadMatchesQuery({ id: '1', name: 'Sydney' }, '')).toBe(true);
    expect(threadMatchesQuery({ id: '1', name: 'Sydney' }, 'syd')).toBe(true);
    expect(threadMatchesQuery({ id: '1', name: 'Sydney' }, 'ali')).toBe(false);
  });

  it('formats thread timestamps relative to today', () => {
    const now = new Date('2026-12-10T20:00:00.000Z').getTime();
    expect(
      formatThreadTime(
        {
          id: '1',
          sortedMessages: [{ date: '2026-12-10T18:30:00.000Z', message: 'hi' }],
        },
        now
      )
    ).toMatch(/\d/);
    expect(
      formatThreadTime(
        {
          id: '2',
          sortedMessages: [{ date: '2026-12-09T18:30:00.000Z', message: 'hi' }],
        },
        now
      )
    ).toBe('Yesterday');
  });
});
