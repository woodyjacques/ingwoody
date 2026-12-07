import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import authService from '../services/authService';
import type { SessionUser, Role } from '../services/authService';

interface AuthContextType {
  user: SessionUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  hasRole: (...roles: Role[]) => boolean;
  setSession: (user: SessionUser) => void;
  refresh: () => Promise<SessionUser | null>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() => (authService.token() ? authService.cachedUser() : null));
  const [loading, setLoading] = useState<boolean>(Boolean(authService.token()));

  const refresh = useCallback(async () => {
    if (!authService.token()) { setUser(null); setLoading(false); return null; }
    try {
      const me = await authService.me();
      setUser(me);
      return me;
    } catch {
      authService.logout();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const value = useMemo<AuthContextType>(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    setSession: (u) => { setUser(u); setLoading(false); },
    refresh,
    logout: () => { authService.logout(); setUser(null); },
  }), [user, loading, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
