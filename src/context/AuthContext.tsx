import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch } from '../api/client';
import { hasNativeSession } from '../api/nativeAuth';
import { clearQueryCache, readLastUser, writeLastUser } from '../api/queryClient';
import { applyServerTheme, themeRevision } from '../themeMode';

export type AuthUser = {
  id?: string;
  [key: string]: unknown;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<AuthUser | null>;
  clearUser: () => void;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isAuthenticated: false,
  refreshUser: async () => null,
  clearUser: () => {},
});

type AuthProviderProps = {
  children: ReactNode;
};

// The native app knows a session exists from its stored tokens, so it can open on the
// last signed-in user while /auth/me confirms it. Web cookies are httpOnly, so web waits.
function initialCachedUser(): AuthUser | null {
  if (!hasNativeSession()) return null;
  const cached = readLastUser<AuthUser>();
  return cached?.id ? cached : null;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(initialCachedUser);
  const [loading, setLoading] = useState(() => user === null);
  const [lastOwnerId] = useState(() => {
    const lastId = readLastUser<AuthUser>()?.id;
    return lastId ? String(lastId) : null;
  });
  const ownerIdRef = useRef<string | null>(lastOwnerId);

  const adoptUser = useCallback((next: AuthUser | null) => {
    const nextId = next?.id ? String(next.id) : null;
    if (ownerIdRef.current && ownerIdRef.current !== nextId) {
      clearQueryCache();
    }
    ownerIdRef.current = nextId;
    if (next && nextId) writeLastUser(next);
    setUser(next);
  }, []);

  const refreshUser = useCallback(async () => {
    const started = themeRevision();
    try {
      const res = await apiFetch('/auth/me');
      const data = await res.json();
      if (started !== themeRevision()) return data.user ?? null;
      applyServerTheme(data.user?.theme, started);
      adoptUser(data.user ?? null);
      return data.user ?? null;
    } catch {
      if (started === themeRevision()) adoptUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [adoptUser]);

  const clearUser = useCallback(() => {
    adoptUser(null);
    setLoading(false);
  }, [adoptUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user?.id),
        refreshUser,
        clearUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
