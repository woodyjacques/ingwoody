import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import contactsService, { CONTACT_STATUS_LABEL } from '../../services/contactsService';
import type { CompanyContact } from '../../services/contactsService';
import { errorMessage } from '../../services/api';
import { Avatar, Empty, Level, Score, fmtDate, timeLeft } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { countryLabel } from '../../data/stack';

const COLOR: Record<string, string> = { sent: 'chip--sand', accepted: 'chip--on', rejected: '', no_response: '' };

export function CompanyContacts() {
  const [list, setList] = useState<CompanyContact[] | null>(null);
  useEffect(() => { contactsService.forCompany().then(setList).catch((e) => toast.error(errorMessage(e))); }, []);
  if (!list) return <Loading full />;
  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Contactos</span><h1 className="font-head text-3xl font-semibold">Tus contactos</h1><p className="lead">Si un candidato no responde en 48 horas, el crédito vuelve a tu cuenta automáticamente.</p></header>
      {list.length === 0 ? <Empty title="Aún no has contactado a nadie" action={<Link to="/empresa/buscar" className="btn btn--primary">Buscar talento</Link>} /> : (
        <div className="grid gap-3">
          {list.map((c) => (
            <article key={c.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {c.junior && <Link to={`/u/${c.junior.slug}`}><Avatar src={c.junior.photoUrl} name={c.junior.fullName} size="sm" /></Link>}
                  <div>
                    <p className="font-bold">{c.junior ? <Link to={`/u/${c.junior.slug}`} className="hover:text-forest">{c.junior.fullName}</Link> : 'Candidato'}</p>
                    <p className="text-sm text-muted">{countryLabel(c.junior?.country)} · {fmtDate(c.createdAt)}</p>
                  </div>
                  {c.junior && <div className="ml-2 hidden items-center gap-2 sm:flex"><Score score={c.junior.score} /><Level level={c.junior.levelLabel ? c.junior.levelLabel.toLowerCase().replace(' ', '_').replace('ó', 'o') : null} /></div>}
                </div>
                <span className={`chip ${COLOR[c.status]}`}>{CONTACT_STATUS_LABEL[c.status]}{c.refunded ? ' · crédito devuelto' : ''}</span>
              </div>
              <details className="mt-3 text-sm"><summary className="cursor-pointer font-bold text-forest">Tu mensaje</summary><p className="panel mt-2 whitespace-pre-wrap">{c.message}</p></details>
              <div className="mt-3 text-sm">
                {c.status === 'sent' && <span className="text-muted">Esperando respuesta · se cierra en {timeLeft(c.expiresAt)}.</span>}
                {c.status === 'accepted' && c.juniorEmail && <span className="text-ink-2">Aceptó. Escríbele a <a href={`mailto:${c.juniorEmail}`} className="font-bold text-forest">{c.juniorEmail}</a>.</span>}
                {c.status === 'rejected' && <span className="text-muted">No está disponible por ahora.</span>}
                {c.status === 'no_response' && <span className="text-muted">Sin respuesta en 48 h. {c.refunded ? 'Te devolvimos el crédito.' : ''}</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
