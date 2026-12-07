import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, MapPin, Play } from 'lucide-react';
import { Github } from './BrandIcons';
import toast from 'react-hot-toast';
import type { PublicJunior } from '../services/publicService';
import companyService from '../services/companyService';
import { errorMessage } from '../services/api';
import { Avatar, Level, Score, StackChips } from './ui';
import { ContactButton } from './ContactButton';

/** Tarjeta de candidato para la búsqueda y los guardados (vista de empresa). */
export function JuniorCard({ j, onChange }: { j: PublicJunior; onChange?: (j: PublicJunior) => void }) {
  const [saved, setSaved] = useState(Boolean(j.saved));
  const toggleSave = async () => {
    try {
      if (saved) await companyService.unsave(j.id); else await companyService.save(j.id);
      setSaved(!saved);
      onChange?.({ ...j, saved: !saved });
      toast.success(saved ? 'Quitado de guardados' : 'Guardado');
    } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <article className="card flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Link to={`/u/${j.slug}`}><Avatar src={j.photoUrl} name={j.fullName} /></Link>
        <div className="min-w-0 flex-1">
          <Link to={`/u/${j.slug}`} className="block truncate font-head text-lg font-semibold hover:text-forest">{j.fullName}</Link>
          <p className="flex items-center gap-1 text-sm text-muted"><MapPin size={14} /> {j.country}</p>
        </div>
        <div className="flex flex-col items-end gap-1"><Score score={j.score} /><Level level={j.level} /></div>
      </div>
      <StackChips items={j.stack} max={5} />
      {j.bio && <p className="line-clamp-2 text-sm text-ink-2">{j.bio}</p>}
      {j.clipUrl && <audio controls preload="none" src={j.clipUrl} className="h-9 w-full" aria-label={`Clip de ${j.fullName}`} />}
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Link to={`/u/${j.slug}`} className="btn btn--ghost btn--sm"><Play size={14} /> Ver perfil</Link>
        {j.githubUrl && <a className="btn btn--ghost btn--sm" href={j.githubUrl} target="_blank" rel="noreferrer"><Github size={14} /></a>}
        <button className="btn btn--ghost btn--sm" onClick={toggleSave} aria-pressed={saved} title={saved ? 'Quitar de guardados' : 'Guardar'}>{saved ? <BookmarkCheck size={14} className="text-forest" /> : <Bookmark size={14} />}</button>
        <div className="ml-auto"><ContactButton junior={j} compact onDone={(s) => onChange?.({ ...j, contactStatus: s })} /></div>
      </div>
    </article>
  );
}
