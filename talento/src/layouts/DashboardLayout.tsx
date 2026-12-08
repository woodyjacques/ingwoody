import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { LogOut, Menu, X, ExternalLink, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { Avatar, Logo, Modal } from '../components/ui';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { linkIngwoody } from '../validation/url';

export interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean }

export function DashboardLayout({ items, title, extra }: { items: NavItem[]; title: string; extra?: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  // Menú lateral plegado (solo escritorio); se recuerda entre visitas.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('talento.sidebar') === 'collapsed');
  const toggleCollapsed = () => setCollapsed((c) => { localStorage.setItem('talento.sidebar', c ? 'open' : 'collapsed'); return !c; });

  const [askExit, setAskExit] = useState(false);
  // Pide confirmación antes de cerrar la sesión.
  const salir = () => setAskExit(true);
  const confirmarSalir = () => { setAskExit(false); logout(); toast.success('Sesión cerrada'); navigate('/'); };

  const nav = (iconsOnly = false) => (
    <nav className="flex flex-col gap-1">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''} ${iconsOnly ? 'nav-link--icon' : ''}`} onClick={() => setOpen(false)} title={iconsOnly ? it.label : undefined} aria-label={it.label}>
          <it.icon size={18} /> {!iconsOnly && it.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className={`min-h-dvh lg:grid ${collapsed ? 'lg:grid-cols-[84px_1fr]' : 'lg:grid-cols-[260px_1fr]'}`}>
      <aside className={`hidden border-r border-line bg-bg-2/60 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col ${collapsed ? 'items-center p-3' : 'p-5'}`}>
        <div className={`mb-6 flex items-center ${collapsed ? 'flex-col gap-3' : 'justify-between gap-2'}`}>
          <Link to="/" aria-label="Inicio">{collapsed ? <Logo compact /> : <Logo />}</Link>
          <button className="sidebar-toggle" onClick={toggleCollapsed} title={collapsed ? 'Abrir menú' : 'Cerrar menú'} aria-label={collapsed ? 'Abrir menú' : 'Cerrar menú'} aria-expanded={!collapsed}>
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        {!collapsed && <p className="mb-2 px-3 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted">{title}</p>}
        {nav(collapsed)}
        <div className={`mt-auto flex flex-col gap-3 pt-6 ${collapsed ? 'items-center' : ''}`}>
          {!collapsed && extra}
          {!collapsed && (
            <div className="panel flex items-center gap-3 text-sm">
              {user?.company && <Avatar src={user.company.logoUrl} name={user.company.name} size="sm" className="shrink-0" />}
              <div className="min-w-0">
                <p className="truncate font-bold">{user?.junior?.fullName || user?.company?.name || 'Administrador'}</p>
                <p className="truncate text-muted">{user?.email}</p>
              </div>
            </div>
          )}
          <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : 'justify-between'}`}>
            <ThemeToggle />
            {collapsed
              ? <button className="btn btn--ghost btn--icon" onClick={salir} title="Salir" aria-label="Salir"><LogOut size={16} /></button>
              : <button className="btn btn--ghost btn--sm" onClick={salir}><LogOut size={16} /> Salir</button>}
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-40 flex h-[64px] items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-md lg:hidden">
          <Link to="/" aria-label="Inicio"><Logo compact /></Link>
          <span className="truncate text-sm font-bold">{title}</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button className="grid h-10 w-10 place-items-center rounded-full border border-line" onClick={() => setOpen((o) => !o)} aria-label="Menú" aria-expanded={open}>{open ? <X size={18} /> : <Menu size={18} />}</button>
          </div>
        </header>
        {open && (
          // Fijo bajo la cabecera: se ve aunque la página esté desplazada hacia abajo.
          <div className="fixed inset-x-0 bottom-0 top-[64px] z-40 overflow-y-auto border-b border-line bg-bg p-4 lg:hidden" role="dialog" aria-label="Menú">
            {nav()}
            {extra && <div className="mt-3">{extra}</div>}
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="truncate text-sm text-muted">{user?.email}</span>
              <button className="btn btn--ghost btn--sm" onClick={salir}><LogOut size={16} /> Salir</button>
            </div>
          </div>
        )}
        <main className="flex-1 px-5 py-6 sm:px-8 lg:px-12 lg:py-10"><div className="mx-auto w-full max-w-[1400px]"><Outlet /></div></main>
        <Modal open={askExit} onClose={() => setAskExit(false)} title="Cerrar sesión">
          <p className="text-sm text-ink-2">¿Seguro que quieres salir de tu cuenta?</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn btn--ghost" onClick={() => setAskExit(false)}>Cancelar</button>
            <button className="btn btn--primary" onClick={confirmarSalir} autoFocus><LogOut size={16} /> Salir</button>
          </div>
        </Modal>
        <footer className="px-4 py-4 text-center text-xs text-muted">
          Talento es una plataforma creada por <a href={linkIngwoody} target="_blank" rel="noreferrer" className="font-bold text-forest">Ing. Woody <ExternalLink size={10} className="inline" /></a>
        </footer>
      </div>
    </div>
  );
}
