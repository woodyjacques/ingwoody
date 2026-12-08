import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { COUNTRIES, COUNTRY_FLAGS } from '../data/stack';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

interface Props {
  value: string;
  onChange: (country: string) => void;
  /** Lista a mostrar; por defecto todos los países. */
  options?: string[];
  /** Texto de la opción vacía (ej. "Todos"); si se indica, se permite elegir ''. */
  emptyLabel?: string;
  required?: boolean;
  id?: string;
}

/**
 * Selector de país con buscador: un botón con la bandera y el nombre, y al abrir un campo
 * de búsqueda (ignora tildes) sobre la lista. El valor guardado sigue siendo el nombre.
 */
export function CountrySelect({ value, onChange, options = COUNTRIES, emptyLabel, required, id }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const all = useMemo(() => [...new Set([value, ...options])].filter(Boolean), [value, options]);
  const items = useMemo(() => {
    const n = norm(q.trim());
    const list = n ? all.filter((c) => norm(c).includes(n)) : all;
    return emptyLabel && !n ? ['', ...list] : list;
  }, [all, q, emptyLabel]);

  useEffect(() => {
    if (!open) return;
    setQ(''); setHi(Math.max(0, items.indexOf(value)));
    setTimeout(() => search.current?.focus(), 0);
    const onDoc = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { setHi(0); }, [q]);
  useEffect(() => {
    listRef.current?.children[hi]?.scrollIntoView?.({ block: 'nearest' });
  }, [hi, open]);

  const pick = (c: string) => { onChange(c); setOpen(false); btnRef.current?.focus(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(items.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (items[hi] !== undefined) pick(items[hi]); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
  };

  const label = (c: string) => (c ? `${COUNTRY_FLAGS[c] || '🌎'} ${c}` : emptyLabel);

  return (
    <div className="cselect" ref={root}>
      <button ref={btnRef} type="button" id={id} className="input cselect__btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } }}>
        <span className="truncate">{value ? label(value) : emptyLabel || 'Elige un país'}</span>
        <ChevronDown size={16} className="shrink-0 text-muted" />
      </button>
      {/* Campo oculto para que `required` del formulario funcione igual que con un <select>. */}
      {required && <input tabIndex={-1} aria-hidden="true" className="cselect__req" value={value} onChange={() => undefined} required />}
      {/* El selector vive dentro de un <label>: sin preventDefault, el clic en la lista se reenviaría al botón y volvería a abrirlo. */}
      {open && (
        <div className="cselect__pop" role="dialog" onClick={(e) => e.preventDefault()}>
          <div className="cselect__search">
            <Search size={15} className="text-muted" />
            <input ref={search} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Buscar país…" aria-label="Buscar país" autoComplete="off" />
          </div>
          <ul ref={listRef} className="cselect__list" role="listbox">
            {items.length === 0 && <li className="cselect__empty">Sin resultados</li>}
            {items.map((c, i) => (
              <li key={c || '__all'} role="option" aria-selected={c === value} className={`cselect__item ${i === hi ? 'is-hi' : ''} ${c === value ? 'is-sel' : ''}`} onMouseEnter={() => setHi(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)}>
                <span className="truncate">{label(c)}</span>
                {c === value && <Check size={15} />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
