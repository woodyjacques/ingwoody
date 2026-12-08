import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Trash2 } from 'lucide-react';
import adminService from '../../services/adminService';
import type { Paged } from '../../services/adminService';
import type { OwnerJob } from '../../services/jobsService';
import { salaryText } from '../../services/jobsService';
import type { ReviewStatus } from '../../services/review';
import { errorMessage } from '../../services/api';
import { Input, Modal, Pagination, StackChips, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { DataCard, DataCards, Field as F, Fields } from '../../components/DataCard';
import { ReviewActions, ReviewChip, ReviewFilter } from './ReviewControls';
import { countryLabel } from '../../data/stack';

export function AdminJobs() {
  const [rv, setRv] = useState<ReviewStatus | ''>('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<OwnerJob> | null>(null);
  const [del, setDel] = useState<OwnerJob | null>(null);
  const [confirm, setConfirm] = useState('');
  const load = () => adminService.jobs(rv, page).then(setData).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { void load(); }, [rv, page]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(errorMessage(e)); } };
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Vacantes {data ? `(${data.total})` : ''}</h1></div><ReviewFilter value={rv} onChange={(v) => { setRv(v); setPage(1); }} /></header>
      {!data ? <Loading /> : (
        <>
          {data.items.length === 0 ? <p className="card text-sm text-muted">No hay vacantes.</p> : (
            <DataCards>
              {data.items.map((j) => (
                <DataCard
                  key={j.id}
                  title={<Link to={`/vacantes/${j.slug}`}>{j.title}</Link>}
                  subtitle={`${j.company.name} · ${j.modalityLabel} · ${j.typeLabel}`}
                  badges={<>{j.status === 'closed' ? <span className="chip chip--muted">Cerrada</span> : <span className="chip chip--on">Abierta</span>}<ReviewChip review={j.review} /></>}
                  actions={<>
                    <ReviewActions compact review={j.review} decide={(s, n) => adminService.reviewJob(j.id, s, n)} rerun={() => adminService.rerunJobReview(j.id)} onChanged={load} />
                    <Link to={`/vacantes/${j.slug}`} className="btn btn--soft btn--icon" title="Ver" aria-label={`Ver ${j.title}`}><Eye size={17} /></Link>
                    <button className="btn btn--danger btn--icon" title="Eliminar vacante" aria-label={`Eliminar ${j.title}`} onClick={() => { setConfirm(''); setDel(j); }}><Trash2 size={17} /></button>
                  </>}
                >
                  <StackChips items={j.stack} max={6} />
                  <Fields>
                    <F label="Ubicación">{j.country ? `${countryLabel(j.country)}${j.city ? ` · ${j.city}` : ''}` : 'Cualquier país'}</F>
                    <F label="Salario">{salaryText(j) || 'No indicado'}</F>
                    <F label="Postulaciones">{j.applications.total} ({j.applications.pending} sin responder)</F>
                    <F label="Publicada">{fmtDate(j.createdAt)}</F>
                    {j.review.note && <F label="Revisión" wide><span className="text-xs">{j.review.note}{j.review.issues.length ? ` · ${j.review.issues.join(' · ')}` : ''}</span></F>}
                  </Fields>
                </DataCard>
              ))}
            </DataCards>
          )}
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
      <Modal open={!!del} onClose={() => setDel(null)} title="Eliminar vacante">
        {del && (<><p className="text-sm text-ink-2">Se borrará <strong>{del.title}</strong> de {del.company.name} con sus postulaciones. Escribe <strong>ELIMINAR</strong> para confirmar.</p><Input className="mt-2" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="ELIMINAR" autoFocus /><div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setDel(null)}>Cancelar</button><button className="btn btn--danger" disabled={confirm.trim() !== 'ELIMINAR'} onClick={() => { const j = del; setDel(null); void act(() => adminService.removeJob(j.id), 'Vacante eliminada'); }}>Eliminar</button></div></>)}
      </Modal>
    </div>
  );
}
