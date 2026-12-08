import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Briefcase, Building2, MapPin, Send, SlidersHorizontal, Wallet, X } from 'lucide-react';
import toast from 'react-hot-toast';
import jobsService from '../../services/jobsService';
import type { JobDetail, JobList } from '../../services/jobsService';
import { APPLICATION_LABEL, JOB_TYPE_LABEL, MODALITY_LABEL, salaryText } from '../../services/jobsService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Empty, Field, Input, Modal, Pagination, Select, StackChips, Textarea, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { JobCard } from '../../components/JobCard';
import { CountrySelect } from '../../components/CountrySelect';
import { COUNTRIES, STACK_OPTIONS, countryLabel, stackLabel } from '../../data/stack';

const POPULAR = ['javascript', 'typescript', 'react', 'nodejs', 'nestjs', 'python', 'java', 'mysql', 'postgresql', 'react-native', 'flutter', 'php'];

/** Lista pública de vacantes aprobadas y abiertas. */
export function Jobs() {
  const [stack, setStack] = useState<string[]>([]);
  const [modality, setModality] = useState('');
  const [type, setType] = useState('');
  const [country, setCountry] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [res, setRes] = useState<JobList | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    jobsService.list({ stack, modality: modality || undefined, type: type || undefined, country: country || undefined, q: q || undefined, page }).then(setRes).catch((e) => toast.error(errorMessage(e))).finally(() => setLoading(false));
  }, [stack, modality, type, country, q, page]);

  const toggle = (k: string) => { setPage(1); setStack((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k])); };
  const clear = () => { setStack([]); setModality(''); setType(''); setCountry(''); setQ(''); setPage(1); };
  const hasFilters = Boolean(stack.length || modality || type || country || q);

  return (
    <div className="container grid gap-6 py-10">
      <header><span className="eyebrow"><Briefcase size={14} /> Vacantes</span><h1 className="font-head text-3xl font-semibold sm:text-4xl">Ofertas para desarrolladores junior</h1><p className="mt-2 max-w-2xl text-ink-2">Publicadas por empresas verificadas y revisadas antes de salir. Postúlate con tu perfil de Talento: tu puntaje del examen habla por ti.</p></header>
      <section className="card grid gap-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Modalidad"><Select value={modality} onChange={(e) => { setModality(e.target.value); setPage(1); }}><option value="">Todas</option>{Object.entries(MODALITY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          <Field label="Tipo"><Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}><option value="">Todos</option>{Object.entries(JOB_TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          <Field label="País"><CountrySelect value={country} options={COUNTRIES} emptyLabel="Todos" onChange={(c) => { setCountry(c); setPage(1); }} /></Field>
          <Field label="Buscar"><Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Cargo o empresa" /></Field>
        </div>
        <div>
          <div className="flex items-center justify-between"><p className="field__label flex items-center gap-1.5"><SlidersHorizontal size={14} /> Stack {stack.length > 0 && `(${stack.length})`}</p><button className="text-xs font-bold text-forest" onClick={() => setShowAll((s) => !s)}>{showAll ? 'Ver menos' : 'Ver todas las tecnologías'}</button></div>
          <div className="mt-2 flex flex-wrap gap-1.5">{(showAll ? STACK_OPTIONS : Array.from(new Set([...stack, ...POPULAR]))).map((k) => <button key={k} type="button" className={`chip ${stack.includes(k) ? 'chip--on' : ''}`} onClick={() => toggle(k)} aria-pressed={stack.includes(k)}>{stackLabel(k)}</button>)}</div>
        </div>
        {hasFilters && <button className="btn btn--ghost btn--sm w-fit" onClick={clear}><X size={14} /> Limpiar filtros</button>}
      </section>
      {loading && !res ? <Loading /> : res && res.items.length === 0 ? (
        <Empty title={hasFilters ? 'Sin vacantes con esos filtros' : 'Todavía no hay vacantes publicadas'} text={hasFilters ? 'Prueba con menos tecnologías o sin filtrar por país.' : 'Las empresas están publicando. Vuelve pronto o completa tu perfil para que te encuentren.'} action={hasFilters ? <button className="btn btn--ghost" onClick={clear}>Limpiar filtros</button> : <Link to="/registro/junior" className="btn btn--primary">Crear mi perfil</Link>} />
      ) : res ? (
        <>
          <p className="text-sm font-semibold text-muted">{res.total} vacante{res.total === 1 ? '' : 's'}{loading ? ' · actualizando…' : ''}</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{res.items.map((j) => <JobCard key={j.id} j={j} />)}</div>
          <Pagination page={res.page} pages={res.pages} onChange={setPage} />
        </>
      ) : null}
    </div>
  );
}

/** Detalle de una vacante con el botón de postulación (solo juniors con perfil aprobado). */
export function JobPage() {
  const { slug = '' } = useParams();
  const { user, isAuthenticated, refresh } = useAuth();
  const [j, setJ] = useState<JobDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => jobsService.detail(slug).then(setJ).catch(() => setNotFound(true));
  useEffect(() => { void load(); }, [slug, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (j && !msg) setMsg(`Hola, me interesa la vacante de ${j.title}. `); }, [j]); // eslint-disable-line react-hooks/exhaustive-deps

  if (notFound) return <div className="container py-16"><Empty title="Esta vacante no está disponible" text="Puede que la empresa la haya cerrado." action={<Link to="/vacantes" className="btn btn--primary">Ver vacantes</Link>} /></div>;
  if (!j) return <Loading full />;
  const salary = salaryText(j);

  const send = async () => {
    setBusy(true);
    try { const r = await jobsService.apply(j.id, msg); toast.success(`Postulación enviada. Te queda${r.credits === 1 ? '' : 'n'} ${r.credits} crédito${r.credits === 1 ? '' : 's'}.`); setOpen(false); await Promise.all([load(), refresh()]); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const applyBlock = j.isOwner ? (
    <p className="alert alert--info">Esta es tu vacante. Así la ven los juniors. <Link to="/empresa/vacantes" className="font-bold underline">Gestionar</Link></p>
  ) : j.applied ? (
    <div className="alert alert--info"><p className="font-bold">Ya te postulaste · {APPLICATION_LABEL[j.applied.status]}</p><p className="mt-1 text-sm">Enviada {fmtDate(j.applied.createdAt)}. <Link to="/junior/postulaciones" className="font-bold underline">Ver mis postulaciones</Link></p></div>
  ) : user?.role === 'junior' ? (
    j.canApply.ok ? <div className="grid gap-1"><button className="btn btn--primary btn--lg" onClick={() => setOpen(true)}><Send size={18} /> Postularme (1 crédito)</button><span className="text-xs text-muted">Tienes {j.credits ?? 0} crédito{j.credits === 1 ? '' : 's'}. Si la empresa no responde, se te devuelve.</span></div> : <div className="alert alert--warn"><p className="text-sm">{j.canApply.reason}</p><Link to={j.canApply.needCredits ? '/junior/creditos' : '/junior'} className="mt-1 inline-block text-sm font-bold underline">{j.canApply.needCredits ? 'Comprar créditos' : 'Ir a mi panel'}</Link></div>
  ) : user?.role === 'company' ? null : (
    <div className="flex flex-wrap gap-2"><Link to={`/entrar?volver=/vacantes/${j.slug}`} className="btn btn--primary btn--lg"><Send size={18} /> Entrar para postularme</Link><Link to="/registro/junior" className="btn btn--ghost btn--lg">Crear mi perfil gratis</Link></div>
  );

  return (
    <div className="container grid gap-6 py-10 lg:grid-cols-[1fr_320px]">
      <article className="grid gap-5">
        <Link to="/vacantes" className="text-sm font-bold text-muted hover:text-forest">← Vacantes</Link>
        <header>
          <div className="flex flex-wrap gap-1.5 text-xs"><span className="chip chip--on">{j.modalityLabel}</span><span className="chip">{j.typeLabel}</span>{j.status === 'closed' && <span className="chip chip--danger">Cerrada</span>}</div>
          <h1 className="mt-2 font-head text-3xl font-semibold sm:text-4xl">{j.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"><span className="flex items-center gap-1"><Building2 size={14} /> {j.company.name}</span><span className="flex items-center gap-1"><MapPin size={14} /> {j.country ? `${countryLabel(j.country)}${j.city ? ` · ${j.city}` : ''}` : 'Cualquier país'}</span>{salary && <span className="flex items-center gap-1"><Wallet size={14} /> {salary}</span>}<span>Publicada {fmtDate(j.createdAt)}</span></p>
        </header>
        {j.stack.length > 0 && <div><p className="field__label">Tecnologías</p><StackChips items={j.stack} max={12} /></div>}
        <div className="card whitespace-pre-wrap text-ink-2">{j.description}</div>
        <div>{applyBlock}</div>
      </article>
      <aside className="card h-fit grid gap-3">
        <div className="flex items-center gap-3"><Avatar src={j.company.logoUrl} name={j.company.name} className="!rounded-xl" /><div><p className="font-head text-lg font-semibold">{j.company.name}</p><p className="text-sm text-muted">{countryLabel(j.company.country)} · {j.company.size} personas</p></div></div>
        {j.company.about && <p className="text-sm text-ink-2">{j.company.about}</p>}
        {j.company.website && <a className="text-sm font-bold text-forest" href={j.company.website} target="_blank" rel="noreferrer">Sitio web</a>}
        {!isAuthenticated && <p className="text-xs text-muted">Las postulaciones van por Talento: la empresa ve tu perfil, tu puntaje y tu mensaje.</p>}
      </aside>
      <Modal open={open} onClose={() => setOpen(false)} title={`Postularme · ${j.title}`}>
        <p className="text-sm text-ink-2">La empresa recibirá tu perfil público, tu puntaje y este mensaje. Si acepta tu postulación, le llega tu correo y a ti el suyo.</p>
        <Field label="Mensaje para la empresa" hint="Entre 20 y 1500 caracteres. Cuenta por qué encajas con esta vacante."><Textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={1500} rows={6} /></Field>
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setOpen(false)}>Cancelar</button><button className="btn btn--primary" disabled={busy || msg.trim().length < 20} onClick={send}><Send size={16} /> {busy ? 'Enviando…' : 'Enviar postulación'}</button></div>
      </Modal>
    </div>
  );
}
