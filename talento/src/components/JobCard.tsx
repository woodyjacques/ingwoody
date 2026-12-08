import { Link } from 'react-router-dom';
import { Briefcase, MapPin, Wallet } from 'lucide-react';
import type { PublicJob } from '../services/jobsService';
import { salaryText } from '../services/jobsService';
import { Avatar, StackChips, fmtDate } from './ui';
import { countryLabel } from '../data/stack';

/** Tarjeta de vacante para la lista pública y la portada. */
export function JobCard({ j }: { j: PublicJob }) {
  const salary = salaryText(j);
  return (
    <article className="card flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Avatar src={j.company.logoUrl} name={j.company.name} className="!rounded-xl" />
        <div className="min-w-0 flex-1">
          <Link to={`/vacantes/${j.slug}`} className="block font-head text-lg font-semibold leading-tight hover:text-forest">{j.title}</Link>
          <p className="truncate text-sm text-muted">{j.company.name}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="chip chip--on">{j.modalityLabel}</span>
        <span className="chip">{j.typeLabel}</span>
        <span className="chip chip--muted"><MapPin size={12} /> {j.country ? `${countryLabel(j.country)}${j.city ? ` · ${j.city}` : ''}` : 'Cualquier país'}</span>
        {salary && <span className="chip chip--sand"><Wallet size={12} /> {salary}</span>}
      </div>
      <StackChips items={j.stack} max={5} />
      <p className="line-clamp-2 text-sm text-ink-2">{j.excerpt}</p>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
        <span>Publicada {fmtDate(j.createdAt)}</span>
        <Link to={`/vacantes/${j.slug}`} className="btn btn--soft btn--sm"><Briefcase size={14} /> Ver vacante</Link>
      </div>
    </article>
  );
}
