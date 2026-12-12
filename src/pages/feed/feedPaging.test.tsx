import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { appendFeedPage, FEED_PREFETCH_AT, useFeedNextPage } from './feedPaging';
import { fetchFeedPage, type FeedData } from '../../api/queries';
import { queryKeys } from '../../api/queryClient';
import type { FeedUser } from '../../types/feed';

jest.mock('../../api/queries', () => ({
  ...jest.requireActual('../../api/queries'),
  fetchFeedPage: jest.fn(),
}));

const mockedFetchPage = fetchFeedPage as jest.MockedFunction<typeof fetchFeedPage>;

function person(n: number): FeedUser {
  return { _id: `u${n}`, email: `p${n}@test`, name: `P${n}` } as FeedUser;
}

function feed(ids: number[], hasMore: boolean): FeedData {
  return {
    users: Object.fromEntries(ids.map((n) => [`p${n}@test`, person(n)])),
    images: Object.fromEntries(ids.map((n) => [`p${n}@test`, [{ image: `img${n}` }]])),
    hasMore,
  } as FeedData;
}

describe('appendFeedPage', () => {
  test('appends new people behind the stack in page order', () => {
    const merged = appendFeedPage(feed([1, 2], true), feed([3, 4], false), new Set());

    expect(Object.keys(merged.users)).toEqual(['p1@test', 'p2@test', 'p3@test', 'p4@test']);
    expect(merged.images['p4@test']).toEqual([{ image: 'img4' }]);
    expect(merged.hasMore).toBe(false);
  });

  test('skips anyone already shown and stops paging when a page adds nobody', () => {
    const seen = new Set(['p3@test']);
    const merged = appendFeedPage(feed([1], true), feed([1, 3], true), seen);

    expect(Object.keys(merged.users)).toEqual(['p1@test']);
    expect(merged.hasMore).toBe(false);
  });
});

describe('useFeedNextPage', () => {
  beforeEach(() => mockedFetchPage.mockReset());

  test('fetches the next page once the stack is low and appends it', async () => {
    const queryClient = new QueryClient();
    const key = queryKeys.feed('me');
    const first = feed([1, 2, 3], true);
    queryClient.setQueryData(key, first);
    mockedFetchPage.mockResolvedValue(feed([4, 5], false));

    renderHook(() =>
      useFeedNextPage({
        queryClient,
        userId: 'me',
        data: queryClient.getQueryData<FeedData>(key),
        visibleCount: 3,
        enabled: true,
      })
    );

    await waitFor(() =>
      expect(Object.keys(queryClient.getQueryData<FeedData>(key)!.users)).toHaveLength(5)
    );
    expect(mockedFetchPage).toHaveBeenCalledWith(['u1', 'u2', 'u3']);
  });

  test('waits while the stack is still full', async () => {
    const queryClient = new QueryClient();
    const data = feed([1, 2, 3, 4, 5, 6, 7], true);

    renderHook(() =>
      useFeedNextPage({
        queryClient,
        userId: 'me',
        data,
        visibleCount: FEED_PREFETCH_AT + 2,
        enabled: true,
      })
    );
    await act(async () => {});

    expect(mockedFetchPage).not.toHaveBeenCalled();
  });
});
