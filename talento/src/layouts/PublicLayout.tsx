import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '../components/ui';
import { ThemeToggle } from '../components/ThemeToggle';
import { Footer } from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../services/authService';
import { linkIngwoody } from '../validation/url';

export function PublicLayout() {
  const { user, isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-50 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="container flex h-[68px] items-center justify-between gap-4">
          <Link to="/" aria-label="Talento, inicio"><Logo /></Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-ink-2 md:flex">
            <NavLink to="/vacantes" className="hover:text-forest">Vacantes</NavLink>
            <NavLink to="/#como-funciona" className="hover:text-forest">Cómo funciona</NavLink>
            <NavLink to="/#empresas" className="hover:text-forest">Para empresas</NavLink>
            <a href={linkIngwoody} target="_blank" rel="noreferrer" className="hover:text-forest">ingwoody.com</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to={homeFor(user?.role)} className="btn btn--primary btn--sm">Mi panel</Link>
            ) : (
              <>
                <Link to="/entrar" className="btn btn--ghost btn--sm hidden sm:inline-flex">Entrar</Link>
                <Link to="/registro" className="btn btn--primary btn--sm">Crear cuenta</Link>
              </>
            )}
            <button className="grid h-10 w-10 place-items-center rounded-full border border-line md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menú" aria-expanded={open}>{open ? <X size={18} /> : <Menu size={18} />}</button>
          </div>
        </div>
        {open && (
          <nav className="container flex flex-col gap-1 pb-4 md:hidden" onClick={() => setOpen(false)}>
            <Link to="/vacantes" className="nav-link">Vacantes</Link>
            <Link to="/#como-funciona" className="nav-link">Cómo funciona</Link>
            <Link to="/#empresas" className="nav-link">Para empresas</Link>
            {!isAuthenticated && <Link to="/entrar" className="nav-link">Entrar</Link>}
            <a href={linkIngwoody} className="nav-link" target="_blank" rel="noreferrer">ingwoody.com</a>
          </nav>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
