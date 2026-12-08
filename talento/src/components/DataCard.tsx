import type { ReactNode } from 'react';

/** Rejilla de tarjetas de datos (sustituye a las tablas en el panel de admin). */
export function DataCards({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`dcards ${className}`}>{children}</div>;
}

interface CardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Chips o estado, arriba a la derecha. */
  badges?: ReactNode;
  /** Contenido libre entre la cabecera y los campos (chips de stack, etc.). */
  children?: ReactNode;
  /** Botones; van al pie de la tarjeta. */
  actions?: ReactNode;
  className?: string;
}

export function DataCard({ title, subtitle, badges, children, actions, className = '' }: CardProps) {
  return (
    <article className={`dcard ${className}`}>
      <header className="dcard__head">
        <div className="min-w-0">
          <h3 className="dcard__title">{title}</h3>
          {subtitle && <p className="dcard__sub">{subtitle}</p>}
        </div>
        {badges && <div className="dcard__badges">{badges}</div>}
      </header>
      {children}
      {actions && <footer className="dcard__actions">{actions}</footer>}
    </article>
  );
}

/** Pares etiqueta/valor dentro de una tarjeta. */
export function Fields({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <dl className={`dcard__fields ${cols === 3 ? 'dcard__fields--3' : ''}`}>{children}</dl>;
}
export function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`dcard__field ${wide ? 'dcard__field--wide' : ''}`}>
      <dt>{label}</dt>
      <dd>{children ?? '—'}</dd>
    </div>
  );
}
