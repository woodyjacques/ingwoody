import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Briefcase, Check, Eye, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import jobsService from '../../services/jobsService';
import type { Applicant, JobInput, OwnerJob } from '../../services/jobsService';
import { APPLICATION_LABEL, CURRENCIES, JOB_TYPE_LABEL, MODALITY_LABEL, salaryText } from '../../services/jobsService';
import type { ProfileReview } from '../../services/review';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Empty, Field, Input, Level, Modal, Score, Select, StackChips, Textarea, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { ReviewBanner } from '../../components/ReviewBanner';
import { ReviewChip } from '../admin/ReviewControls';
import { CountrySelect } from '../../components/CountrySelect';
import { ContactButton } from '../../components/ContactButton';
import { COUNTRIES, STACK_OPTIONS, countryLabel, stackLabel } from '../../data/stack';

const EMPTY: JobInput = { title: '', description: '', stack: [], modality: 'remote', type: 'full_time', country: null, city: null, salaryMin: null, salaryMax: null, salaryCurrency: 'USD' };

function toInput(j: OwnerJob): JobInput {
  return { title: j.title, description: j.description, stack: j.stack, modality: j.modality, type: j.type, country: j.country, city: j.city, salaryMin: j.salaryMin, salaryMax: j.salaryMax, salaryCurrency: j.salaryCurrency };
}

/** Formulario de vacante (crear o editar). */
function JobForm({ initial, onSave, onClose }: { initial: JobInput; onSave: (d: JobInput) => Promise<unknown>; onClose: () => void }) {
  const [d, setD] = useState<JobInput>(initial);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof JobInput>(k: K, v: JobInput[K]) => setD((x) => ({ ...x, [k]: v }));
  const toggle = (k: string) => set('stack', d.stack.includes(k) ? d.stack.filter((x) => x !== k) : [...d.stack, k].slice(0, 12));
  const num = (v: string) => (v.trim() === '' ? null : Math.max(0, Math.round(Number(v))));
  const ok = d.title.trim().length >= 5 && d.description.trim().length >= 50 && (d.modality === 'remote' || d.country);
  const save = async () => { setBusy(true); try { await onSave(d); } finally { setBusy(false); } };
  return (
    <div className="grid gap-4">
      <Field label="Título del cargo" hint="Ej.: Desarrollador junior React · Pasante de backend"><Input value={d.title} onChange={(e) => set('title', e.target.value)} maxLength={120} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Modalidad"><Select value={d.modality} onChange={(e) => set('modality', e.target.value as JobInput['modality'])}>{Object.entries(MODALITY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field label="Tipo"><Select value={d.type} onChange={(e) => set('type', e.target.value as JobInput['type'])}>{Object.entries(JOB_TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field label={d.modality === 'remote' ? 'País (opcional en remoto)' : 'País'}><CountrySelect value={d.country || ''} options={COUNTRIES} emptyLabel="Cualquier país" onChange={(c) => set('country', c || null)} /></Field>
        <Field label="Ciudad (opcional)"><Input value={d.city || ''} onChange={(e) => set('city', e.target.value || null)} maxLength={80} /></Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Salario mínimo al mes (opcional)"><Input type="number" min={0} value={d.salaryMin ?? ''} onChange={(e) => set('salaryMin', num(e.target.value))} /></Field>
        <Field label="Salario máximo al mes (opcional)"><Input type="number" min={0} value={d.salaryMax ?? ''} onChange={(e) => set('salaryMax', num(e.target.value))} /></Field>
        <Field label="Moneda"><Select value={d.salaryCurrency} onChange={(e) => set('salaryCurrency', e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
      </div>
      <div>
        <p className="field__label">Tecnologías ({d.stack.length}/12)</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{STACK_OPTIONS.map((k) => <button key={k} type="button" className={`chip ${d.stack.includes(k) ? 'chip--on' : ''}`} onClick={() => toggle(k)} aria-pressed={d.stack.includes(k)}>{stackLabel(k)}</button>)}</div>
      </div>
      <Field label="Descripción" hint={`Qué harán, qué piden y qué ofrecen. Entre 50 y 3000 caracteres (${d.description.length}). No pongas correo ni WhatsApp: las postulaciones llegan aquí.`}><Textarea value={d.description} onChange={(e) => set('description', e.target.value)} maxLength={3000} rows={8} /></Field>
      <div className="flex justify-end gap-2"><button className="btn btn--ghost" onClick={onClose}>Cancelar</button><button className="btn btn--primary" disabled={!ok || busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar y enviar a revisión'}</button></div>
    </div>
  );
}

export function CompanyJobs() {
  const [data, setData] = useState<{ items: OwnerJob[]; maxOpen: number; review: ProfileReview } | null>(null);
  const [edit, setEdit] = useState<OwnerJob | 'new' | null>(null);
  const [del, setDel] = useState<OwnerJob | null>(null);
  const load = () => jobsService.mine().then(setData).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { void load(); }, []);
  if (!data) return <Loading full />;
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(errorMessage(e)); } };
  const save = async (d: JobInput) => {
    try {
      if (edit === 'new') { await jobsService.create(d); toast.success('Vacante creada. La revisamos en unos minutos y te avisamos por correo.'); } else if (edit) { await jobsService.update(edit.id, d); toast.success('Vacante guardada y enviada a revisión'); }
      setEdit(null); await load();
    } catch (e) { toast.error(errorMessage(e)); }
  };
  const open = data.items.filter((j) => j.status === 'open').length;
  const approved = data.review.status === 'approved';
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><span className="eyebrow"><Briefcase size={14} /> Vacantes</span><h1 className="font-head text-3xl font-semibold">Mis vacantes</h1><p className="mt-1 text-sm text-muted">{open} abierta{open === 1 ? '' : 's'} de {data.maxOpen} posibles. Cada vacante pasa por revisión antes de publicarse.</p></div>
        <button className="btn btn--primary btn--sm" disabled={!approved || open >= data.maxOpen} onClick={() => setEdit('new')}><Plus size={16} /> Nueva vacante</button>
      </header>
      {!approved && <ReviewBanner review={data.review} kind="company" />}
      {data.items.length === 0 ? <Empty title="Todavía no has publicado vacantes" text="Publica una y los juniors evaluados se postularán con su perfil y su puntaje. Aceptar una postulación no cuesta créditos y te da el correo del candidato." action={<button className="btn btn--primary" disabled={!approved} onClick={() => setEdit('new')}><Plus size={16} /> Publicar vacante</button>} /> : (
        <div className="grid gap-3">
          {data.items.map((j) => (
            <article key={j.id} className="card grid gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-head text-xl font-semibold">{j.title}</h2>
                  <p className="text-sm text-muted">{j.modalityLabel} · {j.typeLabel} · {j.country ? `${countryLabel(j.country)}${j.city ? ` · ${j.city}` : ''}` : 'Cualquier país'}{salaryText(j) ? ` · ${salaryText(j)}` : ''} · publicada {fmtDate(j.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">{j.status === 'closed' ? <span className="chip chip--muted">Cerrada</span> : <span className="chip chip--on">Abierta</span>}<ReviewChip review={j.review} /></div>
              </div>
              {j.review.status === 'rejected' && <div className="alert alert--danger text-sm"><p><strong>No publicada:</strong> {j.review.note}</p>{j.review.issues.length > 0 && <ul className="mt-1 list-disc pl-5">{j.review.issues.map((i) => <li key={i}>{i}</li>)}</ul>}<p className="mt-1">Edita la vacante y guarda: se revisa de nuevo.</p></div>}
              {j.review.status === 'pending' && <p className="alert alert--warn text-sm">En revisión. Suele tardar unos minutos; te avisamos por correo.</p>}
              <StackChips items={j.stack} max={8} />
              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Link to={`/empresa/vacantes/${j.id}`} className="btn btn--primary btn--sm"><Users size={16} /> Postulaciones ({j.applications.total}){j.applications.pending > 0 && <span className="ml-1 rounded-full bg-white/20 px-1.5 text-xs">{j.applications.pending} nuevas</span>}</Link>
                <button className="btn btn--soft btn--sm" onClick={() => setEdit(j)}><Pencil size={16} /> Editar</button>
                <Link to={`/vacantes/${j.slug}`} className="btn btn--ghost btn--sm"><Eye size={16} /> Ver</Link>
                {j.status === 'open' ? <button className="btn btn--ghost btn--sm" onClick={() => act(() => jobsService.setStatus(j.id, 'closed'), 'Vacante cerrada')}><X size={16} /> Cerrar</button> : <button className="btn btn--ghost btn--sm" onClick={() => act(() => jobsService.setStatus(j.id, 'open'), 'Vacante abierta de nuevo')}><Check size={16} /> Reabrir</button>}
                <button className="btn btn--ghost btn--sm text-danger" onClick={() => setDel(j)}><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal open={edit !== null} onClose={() => setEdit(null)} title={edit === 'new' ? 'Nueva vacante' : 'Editar vacante'} wide>
        {edit !== null && <JobForm initial={edit === 'new' ? EMPTY : toInput(edit)} onSave={save} onClose={() => setEdit(null)} />}
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Eliminar vacante">
        {del && (<><p className="text-sm text-ink-2">Se borrará <strong>{del.title}</strong> con sus {del.applications.total} postulaciones. Si solo quieres dejar de recibir postulaciones, mejor ciérrala.</p><div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setDel(null)}>Cancelar</button><button className="btn btn--danger" onClick={() => { const j = del; setDel(null); void act(() => jobsService.remove(j.id), 'Vacante eliminada'); }}>Eliminar</button></div></>)}
      </Modal>
    </div>
  );
}

/** Postulaciones de una vacante: aceptar comparte los correos (sin costo: el junior pagó al postularse); responde a tiempo o la postulación se cierra sola. */
export function CompanyJobApplications() {
  const { id = '' } = useParams();
  const { refresh } = useAuth();
  const [data, setData] = useState<{ job: OwnerJob; items: Applicant[]; credits: number } | null>(null);
  const [confirm, setConfirm] = useState<Applicant | null>(null);
  const load = () => jobsService.applications(Number(id)).then(setData).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { void load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data) return <Loading full />;
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); await refresh(); } catch (e) { toast.error(errorMessage(e)); } };
  const { job, items } = data;
  return (
    <div className="grid gap-6">
      <Link to="/empresa/vacantes" className="text-sm font-bold text-muted hover:text-forest">← Mis vacantes</Link>
      <header><span className="eyebrow"><Users size={14} /> Postulaciones</span><h1 className="font-head text-3xl font-semibold">{job.title}</h1><p className="mt-1 text-sm text-muted">{items.length} postulación{items.length === 1 ? '' : 'es'}. Aceptar no cuesta créditos y te da el correo del candidato. Responde pronto: si no, la postulación se cierra sola y el junior recupera su crédito.</p></header>
      {items.length === 0 ? <Empty title="Todavía nadie se ha postulado" text={job.review.status !== 'approved' ? 'La vacante aún no está publicada: se revisa antes de mostrarse a los juniors.' : 'Los juniors verán tu vacante en la lista pública. También puedes buscar candidatos y contactarlos tú.'} action={<Link to="/empresa/buscar" className="btn btn--ghost">Buscar talento</Link>} /> : (
        <div className="grid gap-3">
          {items.map((a) => (
            <article key={a.id} className="card grid gap-3">
              {a.junior ? (
                <div className="flex flex-wrap items-start gap-3">
                  <Link to={`/u/${a.junior.slug}`}><Avatar src={a.junior.photoUrl} name={a.junior.fullName} /></Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/u/${a.junior.slug}`} className="font-head text-lg font-semibold hover:text-forest">{a.junior.fullName}</Link>
                    <p className="text-sm text-muted">{countryLabel(a.junior.country)} · postulado {fmtDate(a.createdAt)}</p>
                    <div className="mt-1"><StackChips items={a.junior.stack} max={6} /></div>
                  </div>
                  <div className="flex flex-col items-end gap-1"><Score score={a.junior.score} /><Level level={a.junior.level} /><span className={`chip ${a.status === 'accepted' ? 'chip--ok' : a.status === 'rejected' ? 'chip--muted' : 'chip--sand'}`}>{APPLICATION_LABEL[a.status]}</span></div>
                </div>
              ) : <p className="text-sm text-muted">Candidato ya no disponible</p>}
              <blockquote className="rounded-xl bg-bg-2 px-4 py-3 text-sm text-ink-2 whitespace-pre-wrap">{a.message}</blockquote>
              {a.status === 'accepted' && a.juniorEmail && <p className="text-sm">Correo del candidato: <a className="font-bold text-forest" href={`mailto:${a.juniorEmail}`}>{a.juniorEmail}</a></p>}
              {a.status === 'sent' && a.junior && (
                <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                  <button className="btn btn--primary btn--sm" onClick={() => setConfirm(a)}><Check size={16} /> Aceptar</button>
                  <button className="btn btn--ghost btn--sm" onClick={() => act(() => jobsService.reject(job.id, a.id), 'Postulación cerrada')}><X size={16} /> No seleccionar</button>
                  <Link to={`/u/${a.junior.slug}`} className="btn btn--ghost btn--sm"><Eye size={16} /> Ver perfil</Link>
                  {a.junior.contactStatus === null && <div className="ml-auto"><ContactButton junior={a.junior} compact /></div>}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Aceptar postulación">
        {confirm?.junior && (<><p className="text-sm text-ink-2">Queda un contacto aceptado con <strong>{confirm.junior.fullName}</strong>: tú recibes su correo y el candidato recibe el tuyo. No se descuentan créditos.</p><div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setConfirm(null)}>Cancelar</button><button className="btn btn--primary" onClick={() => { const a = confirm; setConfirm(null); void act(() => jobsService.accept(job.id, a.id), 'Postulación aceptada: ya tienes su correo'); }}>Aceptar</button></div></>)}
      </Modal>
    </div>
  );
}
