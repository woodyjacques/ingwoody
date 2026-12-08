import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, BadgeCheck, Calendar, Code2, Quote } from 'lucide-react';
import { Github, Linkedin } from '../../components/BrandIcons';
import publicService from '../../services/publicService';
import type { PublicJunior } from '../../services/publicService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Empty, Level, Score, StackChips, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { ContactButton } from '../../components/ContactButton';
import { countryLabel, levelLabel } from '../../data/stack';

export function PublicProfile() {
  const { slug = '' } = useParams();
  const [p, setP] = useState<PublicJunior | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    setP(null); setError(null);
    publicService.profile(slug).then(setP).catch((e) => setError(errorMessage(e, 'Perfil no disponible')));
  }, [slug]);

  useEffect(() => { if (p) document.title = `${p.fullName} · Talento`; return () => { document.title = 'Talento · por Ing. Woody'; }; }, [p]);

  if (error) return <section className="container py-16"><Empty title="Perfil no disponible" text={error} action={<Link to="/" className="btn btn--primary">Ir al inicio</Link>} /></section>;
  if (!p) return <Loading full />;

  const isCompany = user?.role === 'company';
  const isOwner = user?.role === 'junior' && user.junior?.slug === p.slug;

  return (
    <section className="container py-10 md:py-14">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-6">
          <header className="pp reveal">
            <div className="pp__cover"><span className="pp__glow pp__glow--a" /><span className="pp__glow pp__glow--b" /></div>
            <div className="pp__body">
              <div className="pp__top">
                <Avatar src={p.photoUrl} name={p.fullName} size="lg" className="pp__photo" />
                <div className="pp__id">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="pp__name">{p.fullName}</h1>
                    {p.score !== null && <span className="chip chip--ok"><BadgeCheck size={14} /> Evaluado</span>}
                  </div>
                  <p className="pp__meta"><MapPin size={15} /> {countryLabel(p.country)}<span className="pp__dot" /><Calendar size={15} /> Desde {fmtDate(p.memberSince)}</p>
                </div>
                <div className="pp__links">
                  {p.githubUrl && <a className="btn btn--soft btn--sm" href={p.githubUrl} target="_blank" rel="noreferrer"><Github size={16} /> GitHub</a>}
                  {p.linkedinUrl && <a className="btn btn--soft btn--sm" href={p.linkedinUrl} target="_blank" rel="noreferrer"><Linkedin size={16} /> LinkedIn</a>}
                </div>
              </div>

              <dl className="pp__stats">
                <div><dt>Puntaje</dt><dd>{p.score ?? '—'}<small>/100</small></dd></div>
                <div><dt>Nivel</dt><dd className="pp__stat-text">{p.level ? levelLabel(p.level) : 'Sin examen'}</dd></div>
                <div><dt>Tecnologías</dt><dd>{p.stack.length}</dd></div>
                <div><dt>Experiencia</dt><dd className="pp__stat-text">{p.cvSummary?.experienceYears ? `${p.cvSummary.experienceYears} año${p.cvSummary.experienceYears === 1 ? '' : 's'}` : 'Junior'}</dd></div>
              </dl>

              {p.bio && <blockquote className="pp__bio"><Quote size={18} className="pp__quote" /><p>{p.bio}</p></blockquote>}

              <div className="pp__section">
                <p className="pp__label"><Code2 size={14} /> Stack</p>
                <StackChips items={p.stack} max={14} />
                {p.stackOther && <p className="mt-2 text-sm text-muted">También: {p.stackOther}</p>}
              </div>
            </div>
          </header>

          {p.cvSummary && (
            <section className="card card--pad-lg">
              <span className="eyebrow">Resumen del CV</span>
              <p className="mt-3 text-ink-2">{p.cvSummary.summary}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div><p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Experiencia</p><p className="mt-1 text-sm text-ink-2">{p.cvSummary.experience}{p.cvSummary.experienceYears ? ` (${p.cvSummary.experienceYears} año${p.cvSummary.experienceYears === 1 ? '' : 's'})` : ''}</p></div>
                <div><p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Formación</p><p className="mt-1 text-sm text-ink-2">{p.cvSummary.education}</p></div>
              </div>
              {p.cvSummary.projects?.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Proyectos</p>
                  <ul className="mt-1 grid gap-1 text-sm text-ink-2">{p.cvSummary.projects.map((x, i) => <li key={i} className="flex gap-2"><span className="text-forest">•</span>{x}</li>)}</ul>
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="grid gap-4 self-start lg:sticky lg:top-24">
          <div className="card card--pad-lg text-center">
            <span className="eyebrow justify-center">Examen técnico</span>
            {p.score !== null ? (
              <>
                <div className="mt-3 flex items-center justify-center gap-4">
                  <Score score={p.score} size="lg" />
                  <div className="text-left"><p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Nivel</p><Level level={p.level} /><p className="mt-1 text-xs text-muted">Evaluado el {fmtDate(p.lastExamAt)}</p></div>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">Todavía no presentó el examen.</p>
            )}
          </div>

          {isCompany ? (
            <ContactButton junior={p} />
          ) : isOwner ? (
            <Link to="/junior" className="btn btn--ghost btn--block">Este es tu perfil · ir a mi panel</Link>
          ) : (
            <div className="card text-center">
              <p className="font-bold">¿Buscas más talento como este?</p>
              <p className="mt-1 text-sm text-muted">Regístrate gratis y filtra por stack, nivel y país.</p>
              <Link to="/registro/empresa" className="btn btn--primary btn--block mt-4">Registrarme como empresa</Link>
            </div>
          )}
          <p className="text-center text-xs text-muted">Miembro desde {fmtDate(p.memberSince)} · Perfil verificado por Talento</p>
        </aside>
      </div>
    </section>
  );
}
