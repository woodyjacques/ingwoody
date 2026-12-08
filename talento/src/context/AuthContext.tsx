import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import authService from '../services/authService';
import type { SessionUser } from '../services/authService';
import { AuthContext } from './auth-context';
import type { AuthContextType } from './auth-context';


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

  // Funciones estables: quien las use como dependencia de un efecto no lo verá repetirse en cada cambio de sesión.
  const setSession = useCallback((u: SessionUser) => { setUser(u); setLoading(false); }, []);
  const logout = useCallback(() => { authService.logout(); setUser(null); }, []);

  const value = useMemo<AuthContextType>(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    setSession,
    refresh,
    logout,
  }), [user, loading, refresh, setSession, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
