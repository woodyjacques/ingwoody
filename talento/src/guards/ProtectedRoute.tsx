import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../services/authService';
import { homeFor } from '../services/authService';
import { Loading } from '../components/Loading';

/** Exige sesión y, si se indica, un rol. Si el rol no coincide, manda a la casa de su rol. */
export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();
  if (loading) return <Loading full />;
  if (!isAuthenticated) return <Navigate to={`/entrar?volver=${encodeURIComponent(location.pathname)}`} replace />;
  if (roles && user && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
