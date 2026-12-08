import type { ReactNode } from 'react';

/**
 * Carrusel continuo: el contenido se duplica y se desplaza en bucle con CSS. Se pausa al pasar el ratón
 * y se detiene si el usuario pidió menos movimiento. La velocidad depende del número de elementos.
 */
export function Marquee({ children, count, reverse = false, className = '' }: { children: ReactNode; count: number; reverse?: boolean; className?: string }) {
  // Con pocos elementos se repite el grupo hasta tener al menos 8, para que la banda siempre se vea llena.
  const times = Math.max(1, Math.ceil(8 / Math.max(1, count)));
  const group = Array.from({ length: times }, (_, i) => <div key={i} className="contents">{children}</div>);
  const seconds = Math.max(18, count * times * 4);
  return (
    <div className={`marquee ${className}`} aria-live="off">
      <div className={`marquee__track ${reverse ? 'marquee__track--reverse' : ''}`} style={{ animationDuration: `${seconds}s` }}>
        <div className="marquee__group">{group}</div>
        <div className="marquee__group" aria-hidden="true">{group}</div>
      </div>
    </div>
  );
}
