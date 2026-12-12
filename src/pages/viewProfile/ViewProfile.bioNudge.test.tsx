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

describe('KAN-164 starter bio nudge', () => {
  beforeEach(() => apiFetchMock.mockReset());

  test('shows on your own profile while the bio is the starter one', async () => {
    renderProfile('own-1', { bio: 'Hey!', bioGenerated: true });
    await screen.findByTestId('profile-card');
    expect(screen.getByText(/starter bio/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit bio' })).toBeInTheDocument();
  });

  test('hides once the user has written their own bio', async () => {
    renderProfile('own-1', { bio: 'My words', bioGenerated: false });
    await screen.findByTestId('profile-card');
    expect(screen.queryByText(/starter bio/i)).not.toBeInTheDocument();
  });

  test('never shows on someone else’s profile', async () => {
    renderProfile('peer-1', { bio: 'Hey!', bioGenerated: true });
    await screen.findByTestId('profile-card');
    expect(screen.queryByText(/starter bio/i)).not.toBeInTheDocument();
  });
});
