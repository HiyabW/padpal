import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';

jest.mock('../api/client', () => ({
  apiFetch: jest.fn(),
}));

const { apiFetch } = jest.requireMock('../api/client') as {
  apiFetch: jest.Mock;
};

function AuthProbe() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <div>loading</div>;
  return (
    <div>
      <span data-testid="auth-state">
        {isAuthenticated ? `authed:${user?.id}` : 'guest'}
      </span>
    </div>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('starts loading then settles to guest when /auth/me has no user', async () => {
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ user: null }),
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByText('loading')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('guest');
    });
  });

  test('exposes authenticated state when /auth/me returns a user id', async () => {
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ user: { id: 'u-1', name: 'Ada' } }),
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('authed:u-1');
    });
  });
});
