import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { LogOut, Menu, X, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { Logo } from '../components/ui';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

export interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean }

export function DashboardLayout({ items, title, extra }: { items: NavItem[]; title: string; extra?: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const salir = () => { logout(); toast.success('Sesión cerrada'); navigate('/'); };

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
          <it.icon size={18} /> {it.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden border-r border-line bg-bg-2/60 p-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <Link to="/" className="mb-6 block"><Logo /></Link>
        <p className="mb-2 px-3 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted">{title}</p>
        {nav}
        <div className="mt-auto flex flex-col gap-3 pt-6">
          {extra}
          <div className="panel text-sm">
            <p className="truncate font-bold">{user?.junior?.fullName || user?.company?.name || 'Administrador'}</p>
            <p className="truncate text-muted">{user?.email}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <ThemeToggle />
            <button className="btn btn--ghost btn--sm" onClick={salir}><LogOut size={16} /> Salir</button>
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
          <div className="border-b border-line bg-bg p-4 lg:hidden">
            {nav}
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="truncate text-sm text-muted">{user?.email}</span>
              <button className="btn btn--ghost btn--sm" onClick={salir}><LogOut size={16} /> Salir</button>
            </div>
          </div>
        )}
        <main className="container flex-1 py-6 lg:py-10"><Outlet /></main>
        <footer className="px-4 py-4 text-center text-xs text-muted">
          Talento es una plataforma creada por <a href="https://ingwoody.com" target="_blank" rel="noreferrer" className="font-bold text-forest">Ing. Woody <ExternalLink size={10} className="inline" /></a>
        </footer>
      </div>
    </div>
  );
}
