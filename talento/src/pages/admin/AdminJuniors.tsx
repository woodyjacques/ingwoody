import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { AdminJunior, Paged } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Input, Level, Modal, Pagination, Score, StackChips, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';

export function AdminJuniors() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<AdminJunior> | null>(null);
  useEffect(() => { adminService.juniors(q, page).then(setData).catch((e) => toast.error(errorMessage(e))); }, [q, page]);
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Juniors {data ? `(${data.total})` : ''}</h1></div><Input placeholder="Buscar por nombre, correo o slug" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" /></header>
      {!data ? <Loading /> : (
        <>
          <div className="card overflow-x-auto p-0"><table className="table"><thead><tr><th>Nombre</th><th>País</th><th>Stack</th><th>Puntaje</th><th>Estado</th><th>Vistas</th><th>Registro</th></tr></thead><tbody>
            {data.items.map((j) => <tr key={j.id}>
              <td><Link to={`/admin/juniors/${j.id}`} className="font-semibold hover:text-forest">{j.fullName}</Link><br /><span className="text-xs text-muted">{j.email}</span></td>
              <td>{j.country}</td><td className="max-w-[220px]"><StackChips items={j.stack} max={3} /></td>
              <td><div className="flex items-center gap-2"><Score score={j.score} /><Level level={j.level} /></div></td>
              <td className="text-xs">{j.status === 'suspended' ? <span className="chip bg-danger-soft text-danger">Suspendido</span> : j.isVerified ? 'Verificado' : 'Sin verificar'}{!j.isPublic && <span className="block text-muted">oculto</span>}</td>
              <td>{j.viewsCount}</td><td className="text-muted">{fmtDate(j.createdAt)}</td>
            </tr>)}
          </tbody></table></div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export function AdminJuniorDetail() {
  const { id = '' } = useParams();
  const [d, setD] = useState<any>(null);
  const [susp, setSusp] = useState(false);
  const [reason, setReason] = useState('');
  const load = () => adminService.junior(Number(id)).then(setD).catch((e) => toast.error(errorMessage(e)));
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
          <p className="text-sm text-muted">{d.user.email} · {d.country}{d.city ? `, ${d.city}` : ''} · registrado {fmtDate(d.createdAt)} · {d.viewsCount} vistas</p>
          <div className="mt-2 flex flex-wrap items-center gap-2"><Score score={d.score} /><Level level={d.level} />{suspended && <span className="chip bg-danger-soft text-danger">Suspendido: {d.user.suspendedReason}</span>}{!d.user.isVerified && <span className="chip chip--sand">Correo sin verificar</span>}{!d.isPublic && <span className="chip">Perfil oculto</span>}</div>
          <div className="mt-3"><StackChips items={d.stack || []} max={20} /></div>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">{d.githubUrl && <a className="font-bold text-forest" href={d.githubUrl} target="_blank" rel="noreferrer">GitHub</a>}{d.linkedinUrl && <a className="font-bold text-forest" href={d.linkedinUrl} target="_blank" rel="noreferrer">LinkedIn</a>}{d.cvUrl && <a className="font-bold text-forest" href={d.cvUrl} target="_blank" rel="noreferrer">CV</a>}<Link className="font-bold text-forest" to={`/u/${d.slug}`}>Perfil público</Link></div>
        </div>
        <div className="flex flex-col gap-2">
          {!d.user.isVerified && <button className="btn btn--soft btn--sm" onClick={() => act(() => adminService.verify(d.user.id), 'Correo marcado como verificado')}>Verificar correo</button>}
          <button className="btn btn--soft btn--sm" onClick={() => act(() => adminService.allowRetake(d.id), 'Puede repetir el examen')}>Permitir repetir examen</button>
          {suspended ? <button className="btn btn--ghost btn--sm" onClick={() => act(() => adminService.suspend(d.user.id, false), 'Cuenta reactivada')}>Reactivar</button> : <button className="btn btn--danger btn--sm" onClick={() => setSusp(true)}>Suspender</button>}
        </div>
      </header>
      {d.bio && <p className="card text-ink-2">{d.bio}</p>}
      <section className="card card--pad-lg">
        <h2 className="text-xl">Exámenes ({d.exams?.length || 0})</h2>
        {d.exams?.length ? <table className="table mt-3"><thead><tr><th>Fecha</th><th>Estado</th><th>Puntaje</th><th>Cambios de pestaña</th><th>Señales</th><th></th></tr></thead><tbody>{d.exams.map((e: any) => <tr key={e.id}><td className="text-muted">{fmtDate(e.createdAt, true)}</td><td>{e.status}</td><td><Score score={e.score} /></td><td>{e.tabSwitches}</td><td className="text-xs">{(e.flags || []).join(', ') || '—'}</td><td><Link to={`/admin/examenes/${e.id}`} className="btn btn--ghost btn--sm">Ver</Link></td></tr>)}</tbody></table> : <p className="mt-2 text-sm text-muted">Sin exámenes.</p>}
      </section>
      <section className="card card--pad-lg">
        <h2 className="text-xl">Contactos recibidos ({d.contacts?.length || 0})</h2>
        {d.contacts?.length ? <table className="table mt-3"><thead><tr><th>Empresa</th><th>Estado</th><th>Fecha</th></tr></thead><tbody>{d.contacts.map((c: any) => <tr key={c.id}><td>{c.company?.name}</td><td>{c.status}</td><td className="text-muted">{fmtDate(c.createdAt)}</td></tr>)}</tbody></table> : <p className="mt-2 text-sm text-muted">Sin contactos.</p>}
      </section>
      <Modal open={susp} onClose={() => setSusp(false)} title="Suspender cuenta">
        <p className="text-ink-2">El perfil deja de ser visible y la persona no podrá entrar. Indica el motivo (lo verá al intentar entrar).</p>
        <Input className="mt-3" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo" />
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setSusp(false)}>Cancelar</button><button className="btn btn--danger" disabled={reason.trim().length < 3} onClick={() => { setSusp(false); act(() => adminService.suspend(d.user.id, true, reason), 'Cuenta suspendida'); }}>Suspender</button></div>
      </Modal>
    </div>
  );
}
