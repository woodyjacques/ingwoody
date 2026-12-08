import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import contactsService, { CONTACT_STATUS_LABEL } from '../../services/contactsService';
import type { JuniorContact } from '../../services/contactsService';
import { errorMessage } from '../../services/api';
import { Avatar, Empty, fmtDate, timeLeft } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { countryLabel } from '../../data/stack';

const COLOR: Record<string, string> = { sent: 'chip--sand', accepted: 'chip--on', rejected: '', no_response: '' };

export function JuniorContacts() {
  const [list, setList] = useState<JuniorContact[] | null>(null);
  useEffect(() => { contactsService.forJunior().then(setList).catch((e) => toast.error(errorMessage(e))); }, []);
  if (!list) return <Loading full />;
  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Contactos</span><h1 className="font-head text-3xl font-semibold">Empresas que te escribieron</h1></header>
      {list.length === 0 ? (
        <Empty title="Todavía nadie te ha contactado" text="Completa tu perfil y presenta el examen: los perfiles evaluados aparecen primero en las búsquedas." action={<Link to="/junior/examen" className="btn btn--primary">Ir al examen</Link>} />
      ) : (
        <div className="grid gap-3">
          {list.map((c) => (
            <article key={c.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {c.company.logoUrl ? <Avatar src={c.company.logoUrl} name={c.company.name} size="sm" /> : <span className="grid h-11 w-11 place-items-center rounded-xl bg-sand-soft"><Building2 size={20} /></span>}
                  <div><p className="font-bold">{c.company.website ? <a href={c.company.website} target="_blank" rel="noreferrer" className="hover:text-forest">{c.company.name}</a> : c.company.name}</p><p className="text-sm text-muted">{countryLabel(c.company.country)} · {c.company.size} personas · {fmtDate(c.createdAt)}</p></div>
                </div>
                <span className={`chip ${COLOR[c.status]}`}>{CONTACT_STATUS_LABEL[c.status]}</span>
              </div>
              {c.company.about && <p className="mt-3 text-sm text-ink-2">{c.company.about}</p>}
              <blockquote className="panel mt-3 whitespace-pre-wrap text-sm">{c.message}</blockquote>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                {c.status === 'sent' && c.token && <><span className="text-muted">Te quedan {timeLeft(c.expiresAt)} para responder.</span><Link to={`/contactos/${c.token}`} className="btn btn--primary btn--sm">Responder</Link></>}
                {c.status === 'accepted' && c.companyEmail && <span className="text-ink-2">Escríbele a <a href={`mailto:${c.companyEmail}`} className="font-bold text-forest">{c.companyEmail}</a> ({c.company.contactName})</span>}
                {c.status === 'rejected' && <span className="text-muted">Indicaste que no estabas disponible.</span>}
                {c.status === 'no_response' && <span className="text-muted">Se cerró sin respuesta.</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
