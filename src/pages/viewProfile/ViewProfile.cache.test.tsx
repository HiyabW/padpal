import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import ViewProfile from './index';
import { apiFetch } from '../../api/client';
import { queryKeys } from '../../api/queryClient';
import { createTestQueryClient, QueryWrapper } from '../../testUtils/queryWrapper';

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

jest.mock('../feed/components/UserCard', () => ({
  __esModule: true,
  default: ({ user }: { user: { name?: string } }) => (
    <div data-testid="profile-card">{user.name}</div>
  ),
}));

jest.mock('./components/ProfileSettingsSheet', () => () => null);

const apiFetchMock = apiFetch as jest.Mock;

describe('KAN-169 cached profiles', () => {
  beforeEach(() => apiFetchMock.mockReset());

  test('a profile seen before paints at once and refreshes in the background', async () => {
    let resolveFetch: (value: unknown) => void = () => {};
    apiFetchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );
    const client = createTestQueryClient();
    client.setQueryData(
      queryKeys.profile('own-1', 'peer-9'),
      { user: { email: 'peer@padpal.local', _id: 'peer-9', name: 'Jordan' }, images: [] },
      { updatedAt: Date.now() - 60 * 60 * 1000 }
    );
    const router = createMemoryRouter(
      [{ path: '/viewProfile', element: <ViewProfile /> }],
      { initialEntries: ['/viewProfile?id=peer-9'] }
    );

    render(<RouterProvider router={router} />, {
      wrapper: ({ children }) => <QueryWrapper client={client}>{children}</QueryWrapper>,
    });

    expect(screen.getByTestId('profile-card')).toHaveTextContent('Jordan');
    expect(apiFetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFetch({
        ok: true,
        json: async () => ({
          user: { email: 'peer@padpal.local', _id: 'peer-9', name: 'Jordan B' },
          images: [],
        }),
      });
    });

    await waitFor(() =>
      expect(screen.getByTestId('profile-card')).toHaveTextContent('Jordan B')
    );
  });
});
