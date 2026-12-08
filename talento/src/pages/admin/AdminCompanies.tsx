import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import adminService from '../../services/adminService';
import type { AdminCompany, Paged } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Avatar, Field, Input, Modal, Pagination, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { DataCard, DataCards, Field as F, Fields } from '../../components/DataCard';
import { countryLabel } from '../../data/stack';
import { ReviewActions, ReviewChip, ReviewFilter } from './ReviewControls';
import type { ReviewStatus } from '../../services/review';
import { DuplicateActions, DuplicateChip } from './DuplicateControls';

export function AdminCompanies() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [rv, setRv] = useState<ReviewStatus | ''>('');
  const [data, setData] = useState<Paged<AdminCompany> | null>(null);
  const [adj, setAdj] = useState<AdminCompany | null>(null);
  const [delta, setDelta] = useState('1');
  const [note, setNote] = useState('');
  const load = () => adminService.companies(q, page, rv).then(setData).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { void load(); }, [q, page, rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(errorMessage(e)); } };
  const [del, setDel] = useState<AdminCompany | null>(null);
  const [confirm, setConfirm] = useState('');
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Empresas {data ? `(${data.total})` : ''}</h1></div><div className="flex flex-wrap gap-2"><ReviewFilter value={rv} onChange={(v) => { setRv(v); setPage(1); }} /><Input placeholder="Buscar por nombre o correo" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" /></div></header>
      {!data ? <Loading /> : (
        <>
          {data.items.length === 0 ? <p className="card text-sm text-muted">No hay empresas que coincidan.</p> : (
            <DataCards>
              {data.items.map((c) => (
                <DataCard
                  key={c.id}
                  title={<span className="flex items-center gap-2">{c.logoUrl && <Avatar src={c.logoUrl} name={c.name} size="sm" className="!h-8 !w-8 !rounded-lg" />}{c.name}</span>}
                  subtitle={c.website ? <a className="text-forest" href={c.website} target="_blank" rel="noreferrer">{c.website}</a> : c.email}
                  badges={<>{c.status === 'suspended' ? <span className="chip chip--danger">Suspendida</span> : c.isVerified ? <span className="chip chip--ok">Verificada</span> : <span className="chip chip--sand">Sin verificar</span>}<ReviewChip review={c.review} /><DuplicateChip duplicates={c.duplicates} /></>}
                  actions={<>
                    <ReviewActions compact review={c.review} decide={(s, n) => adminService.reviewCompany(c.id, s, n)} rerun={() => adminService.rerunCompanyReview(c.id)} onChanged={load} />
                    <button className="btn btn--soft btn--sm" onClick={() => { setAdj(c); setDelta('1'); setNote(''); }}>Créditos</button>
                    {!c.isVerified && <button className="btn btn--ghost btn--sm" onClick={() => act(() => adminService.verify(c.userId), 'Verificada')}>Verificar</button>}
                    {c.status === 'suspended' ? <button className="btn btn--ghost btn--sm" onClick={() => act(() => adminService.suspend(c.userId, false), 'Reactivada')}>Reactivar</button> : <button className="btn btn--ghost btn--sm" onClick={() => { const r = prompt('Motivo de la suspensión'); if (r) act(() => adminService.suspend(c.userId, true, r), 'Suspendida'); }}>Suspender</button>}
                    <button className="btn btn--danger btn--icon" title="Eliminar empresa" aria-label={`Eliminar ${c.name}`} onClick={() => { setConfirm(''); setDel(c); }}><Trash2 size={17} /></button>
                  </>}
                >
                  <Fields>
                    <F label="Contacto">{c.contactName}<span className="block text-xs text-muted">{c.email}</span></F>
                    <F label="País">{countryLabel(c.country)}<span className="block text-xs text-muted">{c.size} personas</span></F>
                    <F label="Créditos"><span className="font-head text-2xl">{c.credits}</span>{!c.welcomeCreditsAt && c.isVerified && <span className="block text-xs text-muted">sin bienvenida</span>}</F>
                    <F label="Contactos hechos">{c.contacts}</F>
                    <F label="Registro">{fmtDate(c.createdAt)}</F>
                    {c.review.note && <F label="Revisión" wide><span className="text-xs">{c.review.note}{c.review.issues.length ? ` · ${c.review.issues.join(' · ')}` : ''}</span></F>}
                  </Fields>
                  {c.duplicates.length > 0 && <div className="mt-3"><DuplicateActions userId={c.userId} duplicates={c.duplicates} onChanged={load} /></div>}
                </DataCard>
              ))}
            </DataCards>
          )}
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
      <Modal open={Boolean(adj)} onClose={() => setAdj(null)} title={`Ajustar créditos · ${adj?.name}`}>
        <p className="text-sm text-ink-2">Saldo actual: <strong>{adj?.credits}</strong>. Usa un número negativo para restar.</p>
        <div className="mt-3 grid gap-3"><Field label="Cambio"><Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} /></Field><Field label="Nota (la verá la empresa en sus movimientos)"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: cortesía de lanzamiento" /></Field></div>
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setAdj(null)}>Cancelar</button><button className="btn btn--primary" disabled={!Number(delta) || note.trim().length < 3} onClick={() => { const c = adj!; setAdj(null); act(() => adminService.adjustCredits(c.id, Number(delta), note), 'Créditos ajustados'); }}>Aplicar</button></div>
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Eliminar empresa">
        {del && (<>
          <p className="text-sm text-ink-2">Se borrará para siempre la cuenta de <strong>{del.name}</strong> ({del.email}): contactos, pedidos, créditos y candidatos guardados. Esta acción no se puede deshacer.</p>
          <p className="mt-3 text-sm text-ink-2">Escribe <strong>ELIMINAR</strong> para confirmar.</p>
          <Input className="mt-2" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="ELIMINAR" autoFocus />
          <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setDel(null)}>Cancelar</button><button className="btn btn--danger" disabled={confirm.trim() !== 'ELIMINAR'} onClick={() => { const c = del; setDel(null); act(() => adminService.deleteUser(c.userId), 'Empresa eliminada'); }}>Eliminar definitivamente</button></div>
        </>)}
      </Modal>
    </div>
  );
}
