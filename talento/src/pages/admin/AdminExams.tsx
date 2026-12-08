import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { AdminExam, Paged } from '../../services/adminService';
import examService from '../../services/examService';
import { AnswerReview } from '../junior/JuniorExam';
import { errorMessage } from '../../services/api';
import { Level, Pagination, Score, Select, StackChips, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { DataCard, DataCards, Field as F, Fields } from '../../components/DataCard';

const STATUS: Record<string, string> = { in_progress: 'En curso', submitted: 'Enviado', graded: 'Corregido', expired: 'Expirado', failed: 'Error al corregir' };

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
          {data.items.length === 0 ? <p className="card text-sm text-muted">No hay exámenes en este estado.</p> : (
            <DataCards>
              {data.items.map((e) => (
                <DataCard
                  key={e.id}
                  title={<Link to={`/admin/juniors/${e.junior.id}`}>{e.junior.fullName}</Link>}
                  subtitle={fmtDate(e.submittedAt || e.createdAt, true)}
                  badges={<span className={`chip ${e.status === 'graded' ? 'chip--ok' : e.status === 'failed' ? 'chip--danger' : e.status === 'in_progress' ? 'chip--sand' : 'chip--muted'}`}>{STATUS[e.status] || e.status}</span>}
                  actions={<Link to={`/admin/examenes/${e.id}`} className="btn btn--soft btn--sm">Ver examen</Link>}
                >
                  <div className="flex items-center gap-2"><Score score={e.score} /><Level level={e.level} /></div>
                  {e.error && <p className="text-xs text-danger">{e.error}</p>}
                  <Fields>
                    <F label="Cambios de pestaña"><span className={e.tabSwitches > 2 ? 'font-bold text-danger' : ''}>{e.tabSwitches}</span></F>
                    <F label="Señales">{(e.flags || []).length ? <span className="text-xs">{(e.flags || []).join(' · ')}</span> : 'Ninguna'}</F>
                  </Fields>
                </DataCard>
              ))}
            </DataCards>
          )}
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
        {(e.status === 'failed' || e.status === 'submitted') && <button className="btn btn--soft btn--sm" onClick={regrade} disabled={busy}>{busy ? 'Corrigiendo…' : 'Corregir de nuevo'}</button>}
      </header>
      <p className="text-sm text-muted">{e.answers.filter((a) => a.isCorrect).length} de {e.answers.length} correctas · tiempo medio {Math.round(e.answers.reduce((s, a) => s + (a.durationSec || 0), 0) / Math.max(1, e.answers.length))} s por pregunta</p>
      <div className="grid gap-3">
        {e.answers.map((a) => <AnswerReview key={a.idx} a={a} />)}
      </div>
    </div>
  );
}
