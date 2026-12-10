import {
  getLatestPreview,
  getMessageText,
  sortThreads,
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
});
