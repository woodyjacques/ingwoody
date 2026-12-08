import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Trash2 } from 'lucide-react';
import adminService from '../../services/adminService';
import type { AdminJunior, Paged } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Field, Input, Level, Modal, Pagination, Score, StackChips, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { DataCard, DataCards, Field as F, Fields } from '../../components/DataCard';
import { countryLabel } from '../../data/stack';
import { CONTACT_STATUS_LABEL } from '../../services/contactsService';
import { ReviewActions, ReviewChip, ReviewFilter, ReviewSummary } from './ReviewControls';
import type { ReviewStatus } from '../../services/review';
import { DuplicateActions, DuplicateChip } from './DuplicateControls';

const EXAM_STATUS: Record<string, string> = { in_progress: 'En curso', submitted: 'Enviado', graded: 'Calificado', expired: 'Expirado', failed: 'Error al calificar' };

export function AdminJuniors() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [rv, setRv] = useState<ReviewStatus | ''>('');
  const [data, setData] = useState<Paged<AdminJunior> | null>(null);
  const [del, setDel] = useState<AdminJunior | null>(null);
  const [adj, setAdj] = useState<AdminJunior | null>(null);
  const [delta, setDelta] = useState('1');
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState('');
  const load = () => adminService.juniors(q, page, rv).then(setData).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { void load(); }, [q, page, rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const eliminar = async (j: AdminJunior) => {
    try { const r = await adminService.deleteUser(j.userId); toast.success(r.message); await load(); } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Juniors {data ? `(${data.total})` : ''}</h1></div><div className="flex flex-wrap gap-2"><ReviewFilter value={rv} onChange={(v) => { setRv(v); setPage(1); }} /><Input placeholder="Buscar por nombre, correo o slug" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" /></div></header>
      {!data ? <Loading /> : (
        <>
          {data.items.length === 0 ? <p className="card text-sm text-muted">No hay juniors que coincidan.</p> : (
            <DataCards>
              {data.items.map((j) => (
                <DataCard
                  key={j.id}
                  title={<Link to={`/admin/juniors/${j.id}`}>{j.fullName}</Link>}
                  subtitle={j.email}
                  badges={<>
                    {j.status === 'suspended' ? <span className="chip chip--danger">Suspendido</span> : j.isVerified ? <span className="chip chip--ok">Verificado</span> : <span className="chip chip--sand">Sin verificar</span>}
                    {!j.isPublic && <span className="chip chip--muted">Oculto</span>}
                    <ReviewChip review={j.review} />
                    <DuplicateChip duplicates={j.duplicates} />
                  </>}
                  actions={<>
                    <ReviewActions compact review={j.review} decide={(s, n) => adminService.reviewJunior(j.id, s, n)} rerun={() => adminService.rerunJuniorReview(j.id)} onChanged={load} />
                    <button className="btn btn--soft btn--sm" onClick={() => { setAdj(j); setDelta('1'); setNote(''); }}>Créditos</button>
                    <Link to={`/admin/juniors/${j.id}`} className="btn btn--soft btn--icon" title="Ver ficha" aria-label={`Ver ficha de ${j.fullName}`}><Eye size={17} /></Link>
                    <button className="btn btn--danger btn--icon" title="Eliminar cuenta" aria-label={`Eliminar a ${j.fullName}`} onClick={() => { setConfirm(''); setDel(j); }}><Trash2 size={17} /></button>
                  </>}
                >
                  <div className="flex items-center gap-2"><Score score={j.score} /><Level level={j.level} /></div>
                  <Fields>
                    <F label="País">{countryLabel(j.country)}</F>
                    <F label="Registro">{fmtDate(j.createdAt)}</F>
                    <F label="Créditos"><span className="font-head text-2xl">{j.credits}</span>{!j.welcomeCreditsAt && j.isVerified && <span className="block text-xs text-muted">sin bienvenida</span>}</F>
                    <F label="Vistas">{j.viewsCount}</F>
                    <F label="Último examen">{j.lastExamAt ? fmtDate(j.lastExamAt) : 'Sin examen'}</F>
                    <F label="Stack" wide>{j.stack?.length ? <StackChips items={j.stack} max={5} /> : 'Sin definir'}</F>
                  </Fields>
                  {j.duplicates.length > 0 && <div className="mt-3"><DuplicateActions userId={j.userId} duplicates={j.duplicates} onChanged={load} /></div>}
                </DataCard>
              ))}
            </DataCards>
          )}
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
      <Modal open={Boolean(adj)} onClose={() => setAdj(null)} title={`Ajustar créditos · ${adj?.fullName}`}>
        <p className="text-sm text-ink-2">Saldo actual: <strong>{adj?.credits}</strong>. Usa un número negativo para restar.</p>
        <div className="mt-3 grid gap-3"><Field label="Cambio"><Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} /></Field><Field label="Nota (la verá el junior en sus movimientos)"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: cortesía de lanzamiento" /></Field></div>
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setAdj(null)}>Cancelar</button><button className="btn btn--primary" disabled={!Number(delta) || note.trim().length < 3} onClick={async () => { const j = adj!; setAdj(null); try { await adminService.adjustJuniorCredits(j.id, Number(delta), note); toast.success('Créditos ajustados'); await load(); } catch (e) { toast.error(errorMessage(e)); } }}>Aplicar</button></div>
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Eliminar cuenta">
        {del && (<>
          <p className="text-sm text-ink-2">Se borrará para siempre la cuenta de <strong>{del.fullName}</strong> ({del.email}): perfil, exámenes, contactos, archivos y estadísticas. Esta acción no se puede deshacer.</p>
          <p className="mt-3 text-sm text-ink-2">Escribe <strong>ELIMINAR</strong> para confirmar.</p>
          <Input className="mt-2" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="ELIMINAR" autoFocus />
          <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setDel(null)}>Cancelar</button><button className="btn btn--danger" disabled={confirm.trim() !== 'ELIMINAR'} onClick={() => { const j = del; setDel(null); void eliminar(j); }}>Eliminar definitivamente</button></div>
        </>)}
      </Modal>
    </div>
  );
}

export function AdminJuniorDetail() {
  const { id = '' } = useParams();
  const [d, setD] = useState<any>(null);
  const [susp, setSusp] = useState(false);
  const [reason, setReason] = useState('');
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState('');
  const navigate = useNavigate();
  const load = () => adminService.junior(Number(id)).then(setD).catch((e) => toast.error(errorMessage(e)));
  const eliminar = async () => {
    try { const r = await adminService.deleteUser(d.user.id); toast.success(r.message); navigate('/admin/juniors'); } catch (e) { toast.error(errorMessage(e)); }
  };
  useEffect(() => { void load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <Loading full />;
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(errorMessage(e)); } };
  const suspended = d.user.status === 'suspended';
  return (
    <div className="grid gap-6">
      <Link to="/admin/juniors" className="text-sm font-bold text-muted hover:text-forest">← Juniors</Link>
      <header className="card card--pad-lg flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-head text-3xl font-semibold">{d.fullName}</h1>
          <p className="text-sm text-muted">{d.user.email} · {d.country} · registrado {fmtDate(d.createdAt)} · {d.viewsCount} vistas</p>
          <div className="mt-2 flex flex-wrap items-center gap-2"><Score score={d.score} /><Level level={d.level} />{suspended && <span className="chip bg-danger-soft text-danger">Suspendido: {d.user.suspendedReason}</span>}{!d.user.isVerified && <span className="chip chip--sand">Correo sin verificar</span>}{!d.isPublic && <span className="chip">Perfil oculto</span>}{d.review && <ReviewChip review={d.review} />}<DuplicateChip duplicates={d.duplicates || []} /><span className="chip chip--sand">{d.credits} crédito{d.credits === 1 ? '' : 's'}</span></div>
          <div className="mt-3"><StackChips items={d.stack || []} max={20} /></div>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">{d.githubUrl && <a className="font-bold text-forest" href={d.githubUrl} target="_blank" rel="noreferrer">GitHub</a>}{d.linkedinUrl && <a className="font-bold text-forest" href={d.linkedinUrl} target="_blank" rel="noreferrer">LinkedIn</a>}{d.cvUrl && <a className="font-bold text-forest" href={d.cvUrl} target="_blank" rel="noreferrer">CV</a>}<Link className="font-bold text-forest" to={`/u/${d.slug}`}>Perfil público</Link></div>
        </div>
        <div className="flex w-full flex-wrap gap-2 lg:w-auto">
          {d.review && <ReviewActions compact review={d.review} decide={(s, n) => adminService.reviewJunior(d.id, s, n)} rerun={() => adminService.rerunJuniorReview(d.id)} onChanged={load} />}
          {!d.user.isVerified && <button className="btn btn--soft btn--sm flex-1" onClick={() => act(() => adminService.verify(d.user.id), 'Correo marcado como verificado')}>Verificar correo</button>}
          {suspended ? <button className="btn btn--ghost btn--sm flex-1" onClick={() => act(() => adminService.suspend(d.user.id, false), 'Cuenta reactivada')}>Reactivar</button> : <button className="btn btn--danger btn--sm flex-1" onClick={() => setSusp(true)}>Suspender</button>}
          <button className="btn btn--ghost btn--sm flex-1 text-danger" onClick={() => { setConfirm(''); setDel(true); }}>Eliminar cuenta</button>
        </div>
      </header>
      {d.duplicates?.length > 0 && <DuplicateActions userId={d.user.id} duplicates={d.duplicates} onChanged={load} />}
      {d.review && <ReviewSummary review={d.review} />}
      {d.bio && <p className="card text-ink-2">{d.bio}</p>}
      <ExamPolicyCard d={d} onChanged={load} />
      <section className="card card--pad-lg">
        <h2 className="text-xl">Exámenes ({d.exams?.length || 0})</h2>
        {d.exams?.length ? (
          <DataCards className="mt-4">
            {d.exams.map((e: any) => (
              <DataCard key={e.id} title={fmtDate(e.createdAt, true)} badges={<span className={`chip ${e.status === 'graded' ? 'chip--ok' : e.status === 'failed' ? 'chip--danger' : 'chip--muted'}`}>{EXAM_STATUS[e.status] || e.status}</span>} actions={<Link to={`/admin/examenes/${e.id}`} className="btn btn--soft btn--sm">Ver examen</Link>}>
                <Score score={e.score} />
                <Fields>
                  <F label="Cambios de pestaña"><span className={e.tabSwitches > 2 ? 'font-bold text-danger' : ''}>{e.tabSwitches}</span></F>
                  <F label="Señales">{(e.flags || []).length ? <span className="text-xs">{(e.flags || []).join(' · ')}</span> : 'Ninguna'}</F>
                </Fields>
              </DataCard>
            ))}
          </DataCards>
        ) : <p className="mt-2 text-sm text-muted">Sin exámenes.</p>}
      </section>
      <section className="card card--pad-lg">
        <h2 className="text-xl">Contactos recibidos ({d.contacts?.length || 0})</h2>
        {d.contacts?.length ? (
          <DataCards className="mt-4">
            {d.contacts.map((c: any) => (
              <DataCard key={c.id} title={c.company?.name || c.company || '—'} subtitle={fmtDate(c.createdAt)} badges={<span className={`chip ${c.status === 'accepted' ? 'chip--ok' : c.status === 'rejected' ? 'chip--danger' : c.status === 'pending' ? 'chip--sand' : 'chip--muted'}`}>{CONTACT_STATUS_LABEL[c.status as keyof typeof CONTACT_STATUS_LABEL] || c.status}</span>} />
            ))}
          </DataCards>
        ) : <p className="mt-2 text-sm text-muted">Sin contactos.</p>}
      </section>
      <Modal open={del} onClose={() => setDel(false)} title="Eliminar cuenta">
        <p className="text-sm text-ink-2">Se borrará para siempre la cuenta de <strong>{d.fullName}</strong> ({d.user.email}): perfil, exámenes, contactos, archivos y estadísticas. Esta acción no se puede deshacer.</p>
        <p className="mt-3 text-sm text-ink-2">Escribe <strong>ELIMINAR</strong> para confirmar.</p>
        <Input className="mt-2" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="ELIMINAR" autoFocus />
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setDel(false)}>Cancelar</button><button className="btn btn--danger" disabled={confirm.trim() !== 'ELIMINAR'} onClick={() => { setDel(false); void eliminar(); }}>Eliminar definitivamente</button></div>
      </Modal>
      <Modal open={susp} onClose={() => setSusp(false)} title="Suspender cuenta">
        <p className="text-ink-2">El perfil deja de ser visible y la persona no podrá entrar. Indica el motivo (lo verá al intentar entrar).</p>
        <Input className="mt-3" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo" />
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setSusp(false)}>Cancelar</button><button className="btn btn--danger" disabled={reason.trim().length < 3} onClick={() => { setSusp(false); act(() => adminService.suspend(d.user.id, true, reason), 'Cuenta suspendida'); }}>Suspender</button></div>
      </Modal>
    </div>
  );
}

/** Espera para repetir el examen: la general viene de Configuración; aquí se fija una propia o una fecha puntual. */
function ExamPolicyCard({ d, onChanged }: { d: any; onChanged: () => Promise<unknown> }) {
  const pol = d.examPolicy || {};
  const [days, setDays] = useState<string>(pol.cooldownDays ?? '');
  const [date, setDate] = useState<string>(pol.retakeAt ? new Date(pol.retakeAt).toISOString().slice(0, 10) : '');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setDays(pol.cooldownDays ?? ''); setDate(pol.retakeAt ? new Date(pol.retakeAt).toISOString().slice(0, 10) : ''); }, [pol.cooldownDays, pol.retakeAt]);
  const next = pol.nextAllowedAt ? new Date(pol.nextAllowedAt) : null;
  const waiting = next && next > new Date();
  const run = async (fn: () => Promise<{ message: string }>) => {
    setBusy(true);
    try { const r = await fn(); toast.success(r.message); await onChanged(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const save = () => run(() => adminService.examPolicy(d.id, {
    cooldownDays: days.trim() === '' ? null : Math.max(0, Math.min(365, Math.round(Number(days)))),
    retakeAt: date ? new Date(`${date}T00:00:00`).toISOString() : null,
  }));
  return (
    <section className="card card--pad-lg">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl">Repetir el examen</h2>
          <p className="mt-1 text-sm text-muted">
            {d.lastExamAt ? <>Último examen el {fmtDate(d.lastExamAt)}. </> : <>Todavía no ha presentado. </>}
            {waiting ? <>Podrá repetir el <strong>{fmtDate(pol.nextAllowedAt)}</strong>.</> : d.lastExamAt ? <strong>Ya puede repetirlo.</strong> : null}
            {' '}Espera vigente: <strong>{pol.effectiveCooldownDays} días</strong>{pol.cooldownDays === null || pol.cooldownDays === undefined ? ` (valor general: ${pol.generalCooldownDays})` : ' (propia de este junior)'}.
          </p>
        </div>
        <button className="btn btn--soft btn--sm" disabled={busy} onClick={() => run(() => adminService.allowRetake(d.id))}>Permitir repetir ahora</button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
        <Field label="Días de espera para este junior" hint={`Vacío = usar el valor general (${pol.generalCooldownDays} días).`}>
          <Input type="number" min={0} max={365} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder={String(pol.generalCooldownDays)} />
        </Field>
        <Field label="Permitir repetir desde una fecha" hint="Excepción puntual: se borra sola cuando presente el examen.">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <button className="btn btn--primary sm:mt-7" disabled={busy} onClick={save}>Guardar</button>
      </div>
    </section>
  );
}
