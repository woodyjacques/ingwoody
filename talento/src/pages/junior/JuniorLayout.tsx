import { Home, UserRound, ListChecks, MessageSquare, Settings, Briefcase, Coins } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { useAuth } from '../../context/AuthContext';

export function JuniorLayout() {
  const { user } = useAuth();
  const slug = user?.junior?.slug;
  const credits = user?.junior?.credits ?? 0;
  return (
    <DashboardLayout
      title="Mi espacio"
      items={[
        { to: '/junior', label: 'Inicio', icon: Home, end: true },
        { to: '/junior/perfil', label: 'Mi perfil', icon: UserRound },
        { to: '/junior/examen', label: 'Examen técnico', icon: ListChecks },
        { to: '/junior/contactos', label: 'Contactos', icon: MessageSquare },
        { to: '/junior/postulaciones', label: 'Postulaciones', icon: Briefcase },
        { to: '/junior/creditos', label: 'Créditos', icon: Coins },
        { to: '/junior/cuenta', label: 'Cuenta', icon: Settings },
      ]}
      extra={<div className="grid gap-2"><div className="panel flex items-center justify-between"><span className="text-sm font-bold">Créditos</span><span className="font-head text-2xl font-semibold text-forest">{credits}</span></div>{slug && <Link to={`/u/${slug}`} className="btn btn--soft btn--sm">Ver mi perfil público</Link>}</div>}
    />
  );
}
