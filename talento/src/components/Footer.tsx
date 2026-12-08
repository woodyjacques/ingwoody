import { Link } from 'react-router-dom';
import { Logo } from './ui';
import { linkIngwoody } from '../validation/url';

export function Footer() {
  return (
    <footer className="border-t border-line py-10">
      <div className="container flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="text-sm text-muted">Una plataforma creada por <a href={linkIngwoody} className="font-bold text-forest" target="_blank" rel="noreferrer">Ing. Woody</a>.</p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-2">
          <Link to="/registro/junior" className="hover:text-forest">Busco empleo</Link>
          <Link to="/registro/empresa" className="hover:text-forest">Busco talento</Link>
          <Link to="/terminos" className="hover:text-forest">Términos</Link>
          <Link to="/privacidad" className="hover:text-forest">Privacidad</Link>
          <a href={`${linkIngwoody}/#contacto`} className="hover:text-forest" target="_blank" rel="noreferrer">Contacto</a>
        </nav>
      </div>
      <p className="container mt-6 text-xs text-muted">© {new Date().getFullYear()} Talento · ingwoody.com</p>
    </footer>
  );
}
