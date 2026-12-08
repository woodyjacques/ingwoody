import { LayoutDashboard, Users, Building2, Mic, Receipt, MessageSquare, Settings, UserCog, Briefcase } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';

export function AdminLayout() {
  return (
    <DashboardLayout
      title="Administración"
      items={[
        { to: '/admin', label: 'Métricas', icon: LayoutDashboard, end: true },
        { to: '/admin/juniors', label: 'Juniors', icon: Users },
        { to: '/admin/empresas', label: 'Empresas', icon: Building2 },
        { to: '/admin/vacantes', label: 'Vacantes', icon: Briefcase },
        { to: '/admin/examenes', label: 'Exámenes', icon: Mic },
        { to: '/admin/pagos', label: 'Pagos', icon: Receipt },
        { to: '/admin/contactos', label: 'Contactos', icon: MessageSquare },
        { to: '/admin/configuracion', label: 'Configuración', icon: Settings },
        { to: '/admin/cuenta', label: 'Mi cuenta', icon: UserCog },
      ]}
    />
  );
}
