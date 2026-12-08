import { createContext } from 'react';
import type { SessionUser, Role } from '../services/authService';

export interface AuthContextType {
  user: SessionUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  hasRole: (...roles: Role[]) => boolean;
  setSession: (user: SessionUser) => void;
  refresh: () => Promise<SessionUser | null>;
  logout: () => void;
}

/**
 * El contexto vive en su propio módulo para que la recarga en caliente de Vite
 * (al editar AuthContext.tsx o un servicio) no cree un contexto nuevo y rompa
 * la sesión con "useAuth debe usarse dentro de AuthProvider".
 */
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
