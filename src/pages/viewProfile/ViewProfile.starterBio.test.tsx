/**
 * @fileoverview Regression test: the own profile shows no starter-bio pop-up (KAN-197).
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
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

jest.mock('../feed/components/UserCard', () => ({
  __esModule: true,
  default: () => <div data-testid="profile-card" />,
}));

jest.mock('./components/ProfileSettingsSheet', () => () => null);

const apiFetchMock = apiFetch as jest.Mock;

/**
 * Renders the profile page for one user with a mocked profile response.
 * @param id - Profile id in the URL; `own-1` is the signed-in user.
 * @param user - Extra user fields returned by the API.
 */
function renderProfile(id: string, user: Record<string, unknown>) {
  apiFetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({ user: { email: `${id}@padpal.local`, _id: id, ...user }, images: [] }),
  });
  const router = createMemoryRouter(
    [{ path: '/viewProfile', element: <ViewProfile /> }],
    { initialEntries: [`/viewProfile?id=${id}`] }
  );
  render(<RouterProvider router={router} />, { wrapper: QueryWrapper });
}

describe('KAN-197 starter bio pop-up removed', () => {
  beforeEach(() => apiFetchMock.mockReset());

  test('own profile with a starter bio shows no pop-up', async () => {
    renderProfile('own-1', { bio: 'Hey!', bioGenerated: true });
    await screen.findByTestId('profile-card');
    expect(screen.queryByText(/starter bio/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit bio' })).not.toBeInTheDocument();
  });
});
