import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import {
  createMemoryRouter,
  RouterProvider,
} from 'react-router-dom';
import ViewProfile from './index';
import { QueryWrapper } from '../../testUtils/queryWrapper';
import { apiFetch } from '../../api/client';

jest.mock('../../api/client', () => ({
  apiFetch: jest.fn(),
}));

jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'own-1', email: 'me@padpal.local', username: 'me' },
    loading: false,
    isAuthenticated: true,
  }),
}));

const paintedNames: string[] = [];

jest.mock('../feed/components/UserCard', () => ({
  __esModule: true,
  default: ({ user }: { user: { name?: string; username?: string } }) => {
    const label = user.name || user.username || 'card';
    paintedNames.push(label);
    return <div data-testid="profile-card">{label}</div>;
  },
}));

jest.mock('./components/ProfileSettingsSheet', () => () => null);

const apiFetchMock = apiFetch as jest.Mock;
let peerFetchReject: ((reason?: unknown) => void) | null = null;

describe('ViewProfile chat → peer flash', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
    paintedNames.length = 0;
    peerFetchReject = null;
  });

  afterEach(() => {
    peerFetchReject?.(new Error('test teardown'));
    peerFetchReject = null;
  });

  test('does not paint the viewer card after navigating to a peer id', async () => {
    apiFetchMock.mockImplementation((_path: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}')) as { id?: string };
      if (body.id === 'own-1') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            user: {
              email: 'me@padpal.local',
              _id: 'own-1',
              name: 'Alex Own',
              username: 'me',
            },
            images: [],
          }),
        });
      }
      // Peer fetch stays pending so a stale own card would remain visible
      // without the match guard.
      return new Promise((_resolve, reject) => {
        peerFetchReject = reject;
      });
    });

    const router = createMemoryRouter(
      [{ path: '/viewProfile', element: <ViewProfile /> }],
      { initialEntries: ['/viewProfile?id=own-1'] }
    );

    render(<RouterProvider router={router} />, { wrapper: QueryWrapper });

    await waitFor(() =>
      expect(screen.getByTestId('profile-card')).toHaveTextContent('Alex Own')
    );

    paintedNames.length = 0;

    await act(async () => {
      await router.navigate('/viewProfile?id=peer-9');
    });

    // Catch the one-frame stale paint (own card while URL is peer), not only
    // the settled DOM after the fetch-clearing effect.
    expect(paintedNames).not.toContain('Alex Own');
    expect(screen.queryByTestId('profile-card')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Loading profile' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Profile' })
    ).not.toBeInTheDocument();
  });

  test('swaps the title skeleton for the peer name when the profile arrives', async () => {
    let resolvePeer: (value: unknown) => void = () => {};
    apiFetchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePeer = resolve;
        })
    );

    const router = createMemoryRouter(
      [{ path: '/viewProfile', element: <ViewProfile /> }],
      { initialEntries: ['/viewProfile?id=peer-9'] }
    );

    render(<RouterProvider router={router} />, { wrapper: QueryWrapper });

    expect(
      await screen.findByRole('heading', { name: 'Loading profile' })
    ).toBeInTheDocument();
    expect(screen.queryByText('Profile')).not.toBeInTheDocument();

    await act(async () => {
      resolvePeer({
        ok: true,
        json: async () => ({
          user: {
            email: 'peer@padpal.local',
            _id: 'peer-9',
            name: 'Jordan',
            username: 'jordan',
          },
          images: [],
        }),
      });
    });

    expect(
      await screen.findByRole('heading', { name: '@jordan' })
    ).toBeInTheDocument();
    expect(screen.getByTestId('profile-card')).toHaveTextContent('Jordan');
    expect(screen.queryByText('Profile')).not.toBeInTheDocument();
  });
});
