import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { AdminOrder } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Select, fmtDate, fmtMoney } from '../../components/ui';
import { Loading } from '../../components/Loading';

const STATUS: Record<string, string> = { pending: 'Pendiente', paid: 'Pagado', cancelled: 'Cancelado' };

export function AdminOrders() {
  const [status, setStatus] = useState('pending');
  const [list, setList] = useState<AdminOrder[] | null>(null);
  const load = () => adminService.orders(status).then(setList).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { setList(null); void load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(errorMessage(e)); } };
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Pedidos de créditos</h1><p className="lead">Los pedidos por transferencia se marcan como pagados aquí cuando confirmes el depósito. Los de PayPal se confirman solos.</p></div><Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-xs"><option value="">Todos</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></header>
      {!list ? <Loading /> : list.length === 0 ? <p className="card text-sm text-muted">No hay pedidos en este estado.</p> : (
        <div className="card overflow-x-auto p-0"><table className="table"><thead><tr><th>Referencia</th><th>Empresa</th><th>Paquete</th><th>Monto</th><th>Método</th><th>Estado</th><th>Fecha</th><th></th></tr></thead><tbody>
          {list.map((o) => <tr key={o.id}>
            <td className="font-semibold">{o.reference}</td>
            <td>{o.company.name}<br /><span className="text-xs text-muted">{o.company.contactName} · {o.company.email} · saldo {o.company.credits}</span></td>
            <td>{o.packageName} ({o.credits})</td><td>{fmtMoney(o.amountUsd)}</td><td>{o.method === 'paypal' ? 'PayPal' : 'Transferencia'}</td>
            <td>{STATUS[o.status]}{o.paidAt && <span className="block text-xs text-muted">{fmtDate(o.paidAt, true)}</span>}{o.note && <span className="block text-xs text-muted">{o.note}</span>}</td>
            <td className="text-muted">{fmtDate(o.createdAt, true)}</td>
            <td className="whitespace-nowrap text-right">{o.status === 'pending' && <><button className="btn btn--primary btn--sm" onClick={() => { const n = prompt('Nota (opcional): referencia del depósito, banco…') ?? undefined; act(() => adminService.markPaid(o.id, n || undefined), 'Marcado como pagado y créditos acreditados'); }}>Marcar pagado</button><button className="btn btn--ghost btn--sm ml-1" onClick={() => { if (confirm('¿Cancelar este pedido?')) act(() => adminService.cancelOrder(o.id), 'Pedido cancelado'); }}>Cancelar</button></>}</td>
          </tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
