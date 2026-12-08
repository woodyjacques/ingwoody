import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import jobsService from '../../services/jobsService';
import type { MyApplication } from '../../services/jobsService';
import { APPLICATION_LABEL } from '../../services/jobsService';
import { errorMessage } from '../../services/api';
import { Avatar, Empty, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';

const CHIP: Record<string, string> = { sent: 'chip--sand', accepted: 'chip--ok', rejected: 'chip--muted', no_response: 'chip--muted' };

export function JuniorApplications() {
  const [items, setItems] = useState<MyApplication[] | null>(null);
  useEffect(() => { jobsService.myApplications().then(setItems).catch((e) => toast.error(errorMessage(e))); }, []);
  if (!items) return <Loading full />;
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow"><Briefcase size={14} /> Postulaciones</span><h1 className="font-head text-3xl font-semibold">Mis postulaciones</h1></div><Link to="/vacantes" className="btn btn--primary btn--sm">Ver vacantes</Link></header>
      {items.length === 0 ? <Empty title="Aún no te has postulado" text="Mira las vacantes publicadas por empresas verificadas y postúlate con tu perfil." action={<Link to="/vacantes" className="btn btn--primary">Ver vacantes</Link>} /> : (
        <div className="grid gap-3">
          {items.map((a) => (
            <article key={a.id} className="card grid gap-3 sm:grid-cols-[auto_1fr_auto] sm:items-center">
              <Avatar src={a.job.company.logoUrl} name={a.job.company.name} className="!rounded-xl" />
              <div className="min-w-0">
                <Link to={`/vacantes/${a.job.slug}`} className="font-head text-lg font-semibold hover:text-forest">{a.job.title}</Link>
                <p className="text-sm text-muted">{a.job.company.name} · {a.job.modalityLabel} · {a.job.typeLabel}</p>
                <p className="mt-1 text-xs text-muted">Enviada {fmtDate(a.createdAt)}{a.respondedAt ? ` · respondida ${fmtDate(a.respondedAt)}` : ''}</p>
                {a.status === 'accepted' && a.companyEmail && <p className="mt-2 text-sm">La empresa aceptó tu postulación y tiene tu correo. También puedes escribirle a <a className="font-bold text-forest" href={`mailto:${a.companyEmail}`}>{a.companyEmail}</a>.</p>}
              </div>
              <span className={`chip ${CHIP[a.status]} justify-self-start sm:justify-self-end`}>{APPLICATION_LABEL[a.status]}</span>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
