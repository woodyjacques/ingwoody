import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { AdminOrder, AdminRetake } from '../../services/adminService';
import { Link } from 'react-router-dom';
import { errorMessage } from '../../services/api';
import { Select, fmtDate, fmtMoney } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { DataCard, DataCards, Field as F, Fields } from '../../components/DataCard';

const STATUS: Record<string, string> = { pending: 'Pago pendiente', paid: 'Pagado', cancelled: 'Cancelado' };

export function AdminOrders() {
  const [status, setStatus] = useState('pending');
  const [list, setList] = useState<AdminOrder[] | null>(null);
  const [retakes, setRetakes] = useState<AdminRetake[] | null>(null);
  const load = () => Promise.all([adminService.orders(status).then(setList), adminService.examRetakes(status).then(setRetakes)]).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { setList(null); void load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(errorMessage(e)); } };
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Pagos</h1><p className="lead">Todo se cobra por PayPal y se confirma solo: créditos de empresas y repeticiones del examen de juniors.</p></div><Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-xs"><option value="">Todos</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></header>
      <h2 className="text-xl">Créditos de empresas y juniors</h2>
      {!list ? <Loading /> : list.length === 0 ? <p className="card text-sm text-muted">No hay compras en este estado.</p> : (
        <DataCards>
          {list.map((o) => (
            <DataCard
              key={o.id}
              title={o.company ? o.company.name : o.junior ? o.junior.name : '—'}
              subtitle={o.company ? <>{o.company.contactName} · {o.company.email}</> : o.junior ? <>Junior · {o.junior.email}</> : null}
              badges={<span className={`chip ${o.status === 'paid' ? 'chip--ok' : o.status === 'cancelled' ? 'chip--danger' : 'chip--sand'}`}>{STATUS[o.status]}</span>}
              actions={o.status === 'pending' ? <button className="btn btn--ghost btn--sm" onClick={() => { if (confirm('¿Cancelar esta compra?')) act(() => adminService.cancelOrder(o.id), 'Compra cancelada'); }}>Cancelar</button> : undefined}
            >
              <Fields>
                <F label="Referencia"><span className="font-semibold">{o.reference}</span></F>
                <F label="Monto"><span className="font-head text-2xl">{fmtMoney(o.amountUsd)}</span></F>
                <F label="Paquete">{o.packageName} · {o.credits} créditos</F>
                <F label="Fecha">{fmtDate(o.createdAt, true)}</F>
                <F label={o.junior ? 'Saldo del junior' : 'Saldo de la empresa'}>{o.company?.credits ?? o.junior?.credits ?? '—'}</F>
                {o.paidAt && <F label="Pagado">{fmtDate(o.paidAt, true)}</F>}
                {o.note && <F label="Nota" wide>{o.note}</F>}
              </Fields>
            </DataCard>
          ))}
        </DataCards>
      )}
      <h2 className="text-xl">Repeticiones del examen</h2>
      {!retakes ? <Loading /> : retakes.length === 0 ? <p className="card text-sm text-muted">No hay pagos de repetición en este estado.</p> : (
        <DataCards>
          {retakes.map((r) => (
            <DataCard
              key={r.id}
              title={<Link to={`/admin/juniors/${r.junior.id}`}>{r.junior.fullName}</Link>}
              subtitle="Repetir el examen sin esperar"
              badges={<span className={`chip ${r.status === 'paid' ? 'chip--ok' : r.status === 'cancelled' ? 'chip--danger' : 'chip--sand'}`}>{STATUS[r.status]}</span>}
            >
              <Fields>
                <F label="Referencia"><span className="font-semibold">{r.reference}</span></F>
                <F label="Monto"><span className="font-head text-2xl">{fmtMoney(r.amountUsd)}</span></F>
                <F label="Fecha">{fmtDate(r.createdAt, true)}</F>
                {r.paidAt && <F label="Pagado">{fmtDate(r.paidAt, true)}</F>}
                {r.note && <F label="Nota" wide>{r.note}</F>}
              </Fields>
            </DataCard>
          ))}
        </DataCards>
      )}
    </div>
  );
}
