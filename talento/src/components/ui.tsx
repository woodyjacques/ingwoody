import { useEffect, useState } from 'react';
import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { levelLabel, stackLabel } from '../data/stack';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-forest font-head text-lg font-semibold text-white [data-theme=dark]_&:text-[#0f1412]" style={{ color: 'var(--bg)' }}>T</span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-head text-xl font-semibold">Talento</span>
          <span className="block text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted">por Ing. Woody</span>
        </span>
      )}
    </span>
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <label className="field" htmlFor={htmlFor}>
      <span className="field__label">{label}</span>
      {children}
      {error ? <span className="field__error">{error}</span> : hint ? <span className="field__hint">{hint}</span> : null}
    </label>
  );
}

export const Input = (props: InputHTMLAttributes<HTMLInputElement>) => <input {...props} className={`input ${props.className || ''}`} />;
export const Select = (props: SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} className={`input ${props.className || ''}`} />;
/** Campo de contraseña con un ojo para mostrarla u ocultarla. */
export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <span className="pwd">
      <Input {...props} type={show ? 'text' : 'password'} className={`pwd__input ${props.className || ''}`} />
      <button type="button" className="pwd__eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} title={show ? 'Ocultar' : 'Mostrar'} tabIndex={-1}>
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  );
}

export const Textarea = (props: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...props} className={`input min-h-[110px] ${props.className || ''}`} />;

export function Avatar({ src, name, size = 'md', className = '' }: { src?: string | null; name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const cls = size === 'lg' ? 'avatar avatar--lg text-4xl' : size === 'sm' ? 'avatar !h-10 !w-10 !rounded-xl text-base' : 'avatar text-xl';
  if (src) return <img src={src} alt={name} className={`${cls} ${className}`} loading="lazy" />;
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('');
  return <span className={`${cls} avatar--fallback ${className}`} aria-label={name}>{initials || '?'}</span>;
}

export function Score({ score, size = 'md' }: { score: number | null; size?: 'md' | 'lg' }) {
  return <span className={`score ${size === 'lg' ? 'score--lg' : ''}`} title="Puntaje del examen técnico">{score ?? '—'}</span>;
}

export function Level({ level }: { level: string | null | undefined }) {
  if (!level) return null;
  return <span className={`level level--${level}`}>{levelLabel(level)}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="card">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-1 font-head text-3xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 py-12 text-center">
      <p className="font-head text-xl font-semibold">{title}</p>
      {text && <p className="max-w-md text-ink-2">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`card card--pad-lg reveal max-h-[92dvh] w-full overflow-y-auto rounded-b-none sm:rounded-b-[var(--radius)] ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-xl">{title}</h3>
          <button className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink-2 hover:bg-bg-2" onClick={onClose} aria-label="Cerrar"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-2">
      <button className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Anterior</button>
      <span className="text-sm font-semibold text-muted">Página {page} de {pages}</span>
      <button className="btn btn--ghost btn--sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Siguiente</button>
    </div>
  );
}

export function StackChips({ items, max = 6, onToggle, selected }: { items: string[]; max?: number; onToggle?: (k: string) => void; selected?: string[] }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((k) => {
        const on = selected?.includes(k);
        const label = stackLabel(k);
        return onToggle ? (
          <button type="button" key={k} className={`chip ${on ? 'chip--on' : ''}`} onClick={() => onToggle(k)} aria-pressed={on}>{label}</button>
        ) : (
          <span key={k} className="chip">{label}</span>
        );
      })}
      {rest > 0 && <span className="chip">+{rest}</span>}
    </div>
  );
}


export const fmtDate = (iso: string | null | undefined, withTime = false) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
};
export const fmtMoney = (n: number) => `US$${Number(n).toFixed(2)}`;
export const timeLeft = (iso: string) => {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'vencido';
  const h = Math.floor(ms / 3_600_000);
  if (h >= 1) return `${h} h`;
  return `${Math.max(1, Math.floor(ms / 60_000))} min`;
};
