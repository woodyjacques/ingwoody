import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { AdminCompany, Paged } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Field, Input, Modal, Pagination, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';

export function AdminCompanies() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<AdminCompany> | null>(null);
  const [adj, setAdj] = useState<AdminCompany | null>(null);
  const [delta, setDelta] = useState('1');
  const [note, setNote] = useState('');
  const load = () => adminService.companies(q, page).then(setData).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { void load(); }, [q, page]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(errorMessage(e)); } };
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Empresas {data ? `(${data.total})` : ''}</h1></div><Input placeholder="Buscar por nombre o correo" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" /></header>
      {!data ? <Loading /> : (
        <>
          <div className="card overflow-x-auto p-0"><table className="table"><thead><tr><th>Empresa</th><th>Contacto</th><th>País</th><th>Créditos</th><th>Contactos</th><th>Estado</th><th>Registro</th><th></th></tr></thead><tbody>
            {data.items.map((c) => <tr key={c.id}>
              <td><span className="font-semibold">{c.name}</span>{c.website && <a className="block text-xs text-forest" href={c.website} target="_blank" rel="noreferrer">{c.website}</a>}</td>
              <td>{c.contactName}<br /><span className="text-xs text-muted">{c.email}</span></td>
              <td>{c.country}<br /><span className="text-xs text-muted">{c.size}</span></td>
              <td className="font-head text-xl">{c.credits}</td><td>{c.contacts}</td>
              <td className="text-xs">{c.status === 'suspended' ? <span className="chip bg-danger-soft text-danger">Suspendida</span> : c.isVerified ? 'Verificada' : 'Sin verificar'}</td>
              <td className="text-muted">{fmtDate(c.createdAt)}</td>
              <td className="whitespace-nowrap text-right">
                <button className="btn btn--soft btn--sm" onClick={() => { setAdj(c); setDelta('1'); setNote(''); }}>Créditos</button>
                {!c.isVerified && <button className="btn btn--ghost btn--sm ml-1" onClick={() => act(() => adminService.verify(c.userId), 'Verificada')}>Verificar</button>}
                {c.status === 'suspended' ? <button className="btn btn--ghost btn--sm ml-1" onClick={() => act(() => adminService.suspend(c.userId, false), 'Reactivada')}>Reactivar</button> : <button className="btn btn--ghost btn--sm ml-1" onClick={() => { const r = prompt('Motivo de la suspensión'); if (r) act(() => adminService.suspend(c.userId, true, r), 'Suspendida'); }}>Suspender</button>}
              </td>
            </tr>)}
          </tbody></table></div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
      <Modal open={Boolean(adj)} onClose={() => setAdj(null)} title={`Ajustar créditos · ${adj?.name}`}>
        <p className="text-sm text-ink-2">Saldo actual: <strong>{adj?.credits}</strong>. Usa un número negativo para restar.</p>
        <div className="mt-3 grid gap-3"><Field label="Cambio"><Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} /></Field><Field label="Nota (la verá la empresa en sus movimientos)"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: cortesía de lanzamiento" /></Field></div>
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setAdj(null)}>Cancelar</button><button className="btn btn--primary" disabled={!Number(delta) || note.trim().length < 3} onClick={() => { const c = adj!; setAdj(null); act(() => adminService.adjustCredits(c.id, Number(delta), note), 'Créditos ajustados'); }}>Aplicar</button></div>
      </Modal>
    </div>
  );
}
