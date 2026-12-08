import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { Github as GithubIcon } from './BrandIcons';
import { Field, Input } from './ui';
import { githubUrlFor, lookupGithubUser, parseGithubUser } from '../utils/validate';
import type { GithubLookup } from '../utils/validate';

type Status = { kind: 'idle' } | { kind: 'checking' } | { kind: 'ok'; user: GithubLookup } | { kind: 'missing' } | { kind: 'bad' } | { kind: 'unknown' };

interface Props {
  value: string;
  /** Recibe la URL normalizada (https://github.com/usuario) o '' si está vacío. */
  onChange: (url: string) => void;
  /** Avisa si el valor actual es aceptable para enviar (vacío cuenta como aceptable cuando no es obligatorio). */
  onValidity?: (ok: boolean) => void;
  required?: boolean;
  hint?: string;
  label?: string;
}

/**
 * Campo de GitHub: acepta usuario o enlace, lo normaliza a https://github.com/usuario y
 * consulta la API pública de GitHub para confirmar que el perfil existe (muestra avatar y nombre).
 */
export function GithubField({ value, onChange, onValidity, required, hint, label = 'GitHub' }: Props) {
  const [text, setText] = useState(value);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const ctrl = useRef<AbortController | null>(null);

  // Si el valor llega de fuera (perfil cargado), reflejarlo.
  useEffect(() => { if (value !== text && parseGithubUser(text) && githubUrlFor(parseGithubUser(text)!) === value) return; setText(value); /* eslint-disable-line react-hooks/exhaustive-deps */ }, [value]);

  useEffect(() => {
    ctrl.current?.abort();
    const user = parseGithubUser(text);
    if (!text.trim()) { setStatus({ kind: 'idle' }); onChange(''); onValidity?.(!required); return; }
    if (!user) { setStatus({ kind: 'bad' }); onValidity?.(false); return; }
    onChange(githubUrlFor(user));
    setStatus({ kind: 'checking' }); onValidity?.(false);
    const c = new AbortController(); ctrl.current = c;
    const t = setTimeout(async () => {
      try {
        const r = await lookupGithubUser(user, c.signal);
        if (c.signal.aborted) return;
        if (r === 'limit') { setStatus({ kind: 'unknown' }); onValidity?.(true); }
        else if (r === null) { setStatus({ kind: 'missing' }); onValidity?.(false); }
        else { setStatus({ kind: 'ok', user: r }); onValidity?.(true); }
      } catch (e) { if (!c.signal.aborted) { setStatus({ kind: 'unknown' }); onValidity?.(true); } }
    }, 450);
    return () => { clearTimeout(t); c.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const error = status.kind === 'bad' ? 'Escribe tu usuario de GitHub o el enlace a tu perfil (github.com/usuario).'
    : status.kind === 'missing' ? 'Ese usuario no existe en GitHub. Revisa que esté bien escrito.' : undefined;

  return (
    <Field label={label} hint={hint} error={error}>
      <div className="relative">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="tu-usuario o https://github.com/tu-usuario"
          autoComplete="off"
          spellCheck={false}
          required={required}
          aria-invalid={status.kind === 'bad' || status.kind === 'missing'}
          className="pr-10"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center">
          {status.kind === 'checking' ? <Loader2 size={16} className="animate-spin text-muted" />
            : status.kind === 'ok' ? <CheckCircle2 size={16} className="text-forest" />
            : status.kind === 'bad' || status.kind === 'missing' ? <XCircle size={16} className="text-danger" />
            : <span className="text-muted"><GithubIcon size={16} /></span>}
        </span>
      </div>
      {status.kind === 'ok' && (
        /* Vista previa tipo WhatsApp: imagen grande, título, descripción y dominio. */
        <a href={status.user.html_url} target="_blank" rel="noreferrer" className="linkcard">
          <img className="linkcard__img" src={`${status.user.avatar_url}&s=240`} alt="" />
          <span className="linkcard__body">
            <strong className="linkcard__title">{status.user.name ? `${status.user.name} (${status.user.login})` : status.user.login} · GitHub</strong>
            <span className="linkcard__desc">
              {status.user.bio ? status.user.bio : `${status.user.login} tiene ${status.user.public_repos} repositorios públicos.`}
              {' '}{[status.user.company, status.user.location].filter(Boolean).join(' · ')}
            </span>
            <span className="linkcard__meta">{status.user.public_repos} repos · {status.user.followers} seguidores</span>
            <span className="linkcard__domain">github.com/{status.user.login}</span>
          </span>
        </a>
      )}
      {status.kind === 'unknown' && <span className="field__hint">No pudimos comprobar el perfil ahora mismo; lo guardaremos tal cual.</span>}
    </Field>
  );
}
