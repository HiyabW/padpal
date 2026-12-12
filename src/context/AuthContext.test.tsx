import { act, render, screen, waitFor } from '@testing-library/react';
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

describe('AuthProvider cache isolation (KAN-169)', () => {
  const { queryClient } = jest.requireActual('../api/queryClient') as typeof import('../api/queryClient');

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    queryClient.clear();
  });

  function seedCacheFor(userId: string) {
    localStorage.setItem('padpal.lastUser', JSON.stringify({ id: userId }));
    queryClient.setQueryData(['feed', userId], { users: { a: {} }, images: {} });
  }

  test('drops the cache when a different account signs in', async () => {
    seedCacheFor('u-old');
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ user: { id: 'u-new' } }),
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('authed:u-new');
    });
    expect(queryClient.getQueryData(['feed', 'u-old'])).toBeUndefined();
    expect(JSON.parse(localStorage.getItem('padpal.lastUser') || '{}').id).toBe('u-new');
  });

  test('keeps the cache for the same account', async () => {
    seedCacheFor('u-1');
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ user: { id: 'u-1' } }),
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('authed:u-1');
    });
    expect(queryClient.getQueryData(['feed', 'u-1'])).toBeDefined();
  });

  test('clears the cache and the stored user on logout', async () => {
    seedCacheFor('u-1');
    localStorage.setItem('padpal.queryCache', '{}');
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ user: { id: 'u-1' } }),
    });
    let logout: () => void = () => {};
    function LogoutProbe() {
      logout = useAuth().clearUser;
      return null;
    }

    render(
      <AuthProvider>
        <AuthProbe />
        <LogoutProbe />
      </AuthProvider>
    );
    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('authed:u-1');
    });

    act(() => logout());

    expect(screen.getByTestId('auth-state')).toHaveTextContent('guest');
    expect(queryClient.getQueryData(['feed', 'u-1'])).toBeUndefined();
    expect(localStorage.getItem('padpal.queryCache')).toBeNull();
    expect(localStorage.getItem('padpal.lastUser')).toBeNull();
  });
});
