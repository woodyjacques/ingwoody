import { Home, UserRound, ListChecks, MessageSquare, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { useAuth } from '../../context/AuthContext';

export function JuniorLayout() {
  const { user } = useAuth();
  const slug = user?.junior?.slug;
  return (
    <DashboardLayout
      title="Mi espacio"
      items={[
        { to: '/junior', label: 'Inicio', icon: Home, end: true },
        { to: '/junior/perfil', label: 'Mi perfil', icon: UserRound },
        { to: '/junior/examen', label: 'Examen técnico', icon: ListChecks },
        { to: '/junior/contactos', label: 'Contactos', icon: MessageSquare },
        { to: '/junior/cuenta', label: 'Cuenta', icon: Settings },
      ]}
      extra={slug ? <Link to={`/u/${slug}`} className="btn btn--soft btn--sm">Ver mi perfil público</Link> : null}
    />
  );
}
