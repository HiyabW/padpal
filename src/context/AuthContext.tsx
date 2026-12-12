/**
 * @fileoverview Auth context: loads the signed-in user from `/auth/me`, caches it for fast
 * launches, applies their saved theme, and clears the query cache when the account changes.
 */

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
import { identifyUser, resetAnalytics } from '../analytics/posthog';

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

/**
 * Picks the user to render before `/auth/me` answers. Native builds know a session exists from
 * their stored tokens, so they open on the last signed-in user; web cookies are httpOnly, so web waits.
 * @returns The cached user on native with a session, else null.
 */
function initialCachedUser(): AuthUser | null {
  if (!hasNativeSession()) return null;
  const cached = readLastUser<AuthUser>();
  return cached?.id ? cached : null;
}

/**
 * Provides the signed-in user and helpers to refresh or clear it.
 * @param props - Provider props.
 * @param props.children - App tree.
 * @returns The provider element.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(initialCachedUser);
  const [loading, setLoading] = useState(() => user === null);
  const [lastOwnerId] = useState(() => {
    const lastId = readLastUser<AuthUser>()?.id;
    return lastId ? String(lastId) : null;
  });
  const ownerIdRef = useRef<string | null>(lastOwnerId);

  /**
   * Sets the current user, clearing cached queries when it belongs to a different account, and
   * links or unlinks analytics to the user's internal id.
   * @param next - New user, or null when signed out.
   */
  const adoptUser = useCallback((next: AuthUser | null) => {
    const nextId = next?.id ? String(next.id) : null;
    if (ownerIdRef.current && ownerIdRef.current !== nextId) {
      clearQueryCache();
    }
    ownerIdRef.current = nextId;
    if (nextId) identifyUser(nextId);
    else resetAnalytics();
    if (next && nextId) writeLastUser(next);
    setUser(next);
  }, []);

  /**
   * Reloads the user from `/auth/me` and applies their theme unless the user changed it locally
   * while the request was in flight.
   * @returns The user, or null when signed out.
   */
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

  /**
   * Signs the user out locally.
   */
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

/**
 * Reads the auth context.
 * @returns The current auth state and helpers.
 */
export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
