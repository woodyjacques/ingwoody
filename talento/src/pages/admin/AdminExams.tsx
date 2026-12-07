import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { AdminExam, Paged } from '../../services/adminService';
import examService, { TOPIC_LABEL } from '../../services/examService';
import { errorMessage } from '../../services/api';
import { Level, Pagination, Score, Select, StackChips, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';

const STATUS: Record<string, string> = { in_progress: 'En curso', submitted: 'Enviado', graded: 'Calificado', expired: 'Expirado', failed: 'Error al calificar' };

export function AdminExams() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<AdminExam> | null>(null);
  useEffect(() => { adminService.exams(status, page).then(setData).catch((e) => toast.error(errorMessage(e))); }, [status, page]);
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Exámenes {data ? `(${data.total})` : ''}</h1></div><Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="max-w-xs"><option value="">Todos</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></header>
      {!data ? <Loading /> : (
        <>
          <div className="card overflow-x-auto p-0"><table className="table"><thead><tr><th>Junior</th><th>Estado</th><th>Puntaje</th><th>Pestañas</th><th>Señales</th><th>Fecha</th><th></th></tr></thead><tbody>
            {data.items.map((e) => <tr key={e.id}>
              <td><Link to={`/admin/juniors/${e.junior.id}`} className="font-semibold hover:text-forest">{e.junior.fullName}</Link></td>
              <td>{STATUS[e.status] || e.status}{e.error && <span className="block text-xs text-danger">{e.error}</span>}</td>
              <td><div className="flex items-center gap-2"><Score score={e.score} /><Level level={e.level} /></div></td>
              <td className={e.tabSwitches > 2 ? 'font-bold text-danger' : ''}>{e.tabSwitches}</td>
              <td className="max-w-[240px] text-xs">{(e.flags || []).join(' · ') || '—'}</td>
              <td className="text-muted">{fmtDate(e.submittedAt || e.createdAt, true)}</td>
              <td><Link to={`/admin/examenes/${e.id}`} className="btn btn--ghost btn--sm">Ver</Link></td>
            </tr>)}
          </tbody></table></div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export function AdminExamDetail() {
  const { id = '' } = useParams();
  const [e, setE] = useState<Awaited<ReturnType<typeof adminService.exam>> | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => adminService.exam(Number(id)).then(setE).catch((err) => toast.error(errorMessage(err)));
  useEffect(() => { void load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!e) return <Loading full />;
  const regrade = async () => { setBusy(true); try { await examService.regrade(e.id); toast.success('Recalificado'); await load(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); } };
  return (
    <div className="grid gap-6">
      <Link to="/admin/examenes" className="text-sm font-bold text-muted hover:text-forest">← Exámenes</Link>
      <header className="card card--pad-lg flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Examen #{e.id} · {STATUS[e.status] || e.status}</p>
          <h1 className="font-head text-3xl font-semibold"><Link to={`/admin/juniors/${e.junior.id}`} className="hover:text-forest">{e.junior.fullName}</Link></h1>
          <p className="text-sm text-muted">{e.junior.email} · inicio {fmtDate(e.startedAt, true)} · envío {fmtDate(e.submittedAt, true)}</p>
          <div className="mt-2"><StackChips items={e.junior.stack || []} max={10} /></div>
          <div className="mt-3 flex items-center gap-3"><Score score={e.score} size="lg" /><Level level={e.level} /></div>
          {e.feedback && <p className="mt-3 text-ink-2">{e.feedback}</p>}
          <p className="mt-3 text-sm"><strong>Señales anti-trampa:</strong> {e.tabSwitches} cambio(s) de pestaña{e.flags?.length ? ` · ${e.flags.join(' · ')}` : ' · sin otras señales'}</p>
          {e.error && <p className="alert alert--danger mt-3">{e.error}</p>}
        </div>
        {(e.status === 'failed' || e.status === 'submitted' || e.status === 'graded') && <button className="btn btn--soft btn--sm" onClick={regrade} disabled={busy}>{busy ? 'Calificando…' : 'Recalificar con IA'}</button>}
      </header>
      <div className="grid gap-3">
        {e.answers.map((a) => (
          <article key={a.idx} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Pregunta {a.idx + 1} · {TOPIC_LABEL[a.topic] || a.topic}{a.isHighlight ? ' · ⭐ destacada' : ''}{a.timedOut ? ' · fuera de tiempo' : ''} · {a.durationSec ?? 0}s</p><p className="mt-1 font-semibold">{a.question}</p></div>
              <Score score={a.score} />
            </div>
            {a.rubric && <p className="mt-2 text-xs font-semibold text-muted">Correctitud {a.rubric.correctitud}/10 · Claridad {a.rubric.claridad}/10 · Profundidad {a.rubric.profundidad}/10</p>}
            {a.audioUrl && <audio controls preload="none" src={a.audioUrl} className="mt-3 h-9 w-full" />}
            <p className="panel mt-3 whitespace-pre-wrap text-sm">{a.transcript || <em className="text-muted">Sin transcripción</em>}</p>
            {a.feedback && <p className="mt-2 text-sm text-ink-2"><strong>IA:</strong> {a.feedback}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
