import { Home, Search, Coins, MessageSquare, Bookmark, Building2, Settings, Briefcase } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { useAuth } from '../../context/AuthContext';

export function CompanyLayout() {
  const { user } = useAuth();
  const credits = user?.company?.credits ?? 0;
  return (
    <DashboardLayout
      title={user?.company?.name || 'Empresa'}
      items={[
        { to: '/empresa', label: 'Inicio', icon: Home, end: true },
        { to: '/empresa/buscar', label: 'Buscar talento', icon: Search },
        { to: '/empresa/vacantes', label: 'Vacantes', icon: Briefcase },
        { to: '/empresa/guardados', label: 'Guardados', icon: Bookmark },
        { to: '/empresa/contactos', label: 'Contactos', icon: MessageSquare },
        { to: '/empresa/creditos', label: 'Créditos', icon: Coins },
        { to: '/empresa/perfil', label: 'Perfil', icon: Building2 },
        { to: '/empresa/cuenta', label: 'Cuenta', icon: Settings },
      ]}
      extra={<div className="panel flex items-center justify-between"><span className="text-sm font-bold">Créditos</span><span className="font-head text-2xl font-semibold text-forest">{credits}</span></div>}
    />
  );
}
