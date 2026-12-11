import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/** Dispara PageView del Meta Pixel en la carga inicial y en cada cambio de ruta (sin duplicar bajo StrictMode). */
export function MetaPageView() {
  const { pathname, search } = useLocation();
  const last = useRef<string | null>(null);
  useEffect(() => {
    const route = pathname + search;
    if (last.current === route) return;
    last.current = route;
    window.fbq?.('track', 'PageView');
  }, [pathname, search]);
  return null;
}
