import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Coins, CreditCard, Landmark } from 'lucide-react';
import toast from 'react-hot-toast';
import creditsService from '../../services/creditsService';
import type { Order, PackagesResponse, Transaction } from '../../services/creditsService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Modal, fmtDate, fmtMoney } from '../../components/ui';
import { Loading } from '../../components/Loading';

const STATUS: Record<string, string> = { pending: 'Pendiente de pago', paid: 'Pagado', cancelled: 'Cancelado' };
const REASON: Record<string, string> = { purchase: 'Compra', contact: 'Contacto', refund: 'Devolución', admin: 'Ajuste' };

export function CompanyCredits() {
  const { user, refresh } = useAuth();
  const [data, setData] = useState<PackagesResponse | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tx, setTx] = useState<Transaction[]>([]);
  const [choose, setChoose] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState<{ order: Order; instructions: string } | null>(null);
  const [params, setParams] = useSearchParams();

  const load = async () => {
    const [d, o, t] = await Promise.all([creditsService.packages(), creditsService.orders(), creditsService.transactions()]);
    setData(d); setOrders(o); setTx(t);
  };
  useEffect(() => { load().catch((e) => toast.error(errorMessage(e))); }, []);

  // Regreso de PayPal: ?orden=ID&estado=aprobado → capturamos el pago.
  useEffect(() => {
    const id = Number(params.get('orden'));
    const estado = params.get('estado');
    if (!id || !estado) return;
    setParams({}, { replace: true });
    if (estado === 'cancelado') { toast('Pago cancelado. Tu pedido quedó pendiente; puedes cancelarlo abajo.', { icon: 'ℹ️' }); return; }
    const t = toast.loading('Confirmando tu pago con PayPal…');
    creditsService.capture(id).then(async (r) => { toast.dismiss(t); toast.success(r.alreadyPaid ? 'Este pedido ya estaba pagado' : `¡Listo! ${r.order.credits} créditos agregados`); await refresh(); await load(); }).catch((e) => { toast.dismiss(t); toast.error(errorMessage(e)); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buy = async (method: 'paypal' | 'manual') => {
    if (!choose) return;
    setBusy(true);
    try {
      const r = await creditsService.createOrder(choose, method);
      if (method === 'paypal') {
        if (r.approveUrl) location.href = r.approveUrl; else toast.error('PayPal no devolvió el enlace de pago');
      } else {
        setManual({ order: r.order, instructions: r.instructions || '' });
        setChoose(null);
        await load();
      }
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const cancel = async (id: number) => {
    try { await creditsService.cancel(id); toast.success('Pedido cancelado'); await load(); } catch (e) { toast.error(errorMessage(e)); }
  };

  if (!data) return <Loading full />;
  const pack = data.packages.find((p) => p.id === choose);

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><span className="eyebrow"><Coins size={14} /> Créditos</span><h1 className="font-head text-3xl font-semibold">Tienes {user?.company?.credits ?? 0} crédito{user?.company?.credits === 1 ? '' : 's'}</h1><p className="lead">1 crédito = 1 contacto. No vencen. Si el candidato no responde en 48 h, se devuelve.</p></div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {data.packages.map((p) => (
          <button key={p.id} className={`card text-left transition hover:-translate-y-0.5 hover:shadow-md ${p.sortOrder === 2 ? 'border-forest' : ''}`} onClick={() => setChoose(p.id)}>
            {p.sortOrder === 2 && <span className="chip chip--on mb-2">Más elegido</span>}
            <p className="font-head text-2xl font-semibold">{p.name}</p>
            <p className="mt-1 font-head text-4xl font-semibold text-forest">{fmtMoney(p.priceUsd)}</p>
            <p className="text-sm text-muted">{fmtMoney(p.priceUsd / p.credits)} por contacto</p>
            <span className="btn btn--primary btn--sm mt-4 w-full">Elegir</span>
          </button>
        ))}
      </div>

      <section className="card card--pad-lg">
        <h2 className="text-xl">Pedidos</h2>
        {orders.length === 0 ? <p className="mt-2 text-sm text-muted">Sin pedidos todavía.</p> : (
          <div className="mt-3 overflow-x-auto"><table className="table"><thead><tr><th>Referencia</th><th>Paquete</th><th>Monto</th><th>Método</th><th>Estado</th><th>Fecha</th><th></th></tr></thead><tbody>
            {orders.map((o) => <tr key={o.id}><td className="font-semibold">{o.reference}</td><td>{o.packageName}</td><td>{fmtMoney(o.amountUsd)}</td><td>{o.method === 'paypal' ? 'PayPal' : 'Transferencia'}</td><td>{STATUS[o.status]}</td><td className="text-muted">{fmtDate(o.createdAt)}</td><td className="text-right">
              {o.status === 'pending' && o.method === 'manual' && <button className="btn btn--ghost btn--sm" onClick={() => setManual({ order: o, instructions: data.manual.instructions })}>Ver instrucciones</button>}
              {o.status === 'pending' && <button className="btn btn--ghost btn--sm ml-1" onClick={() => cancel(o.id)}>Cancelar</button>}
            </td></tr>)}
          </tbody></table></div>
        )}
      </section>

      <section className="card card--pad-lg">
        <h2 className="text-xl">Movimientos de créditos</h2>
        {tx.length === 0 ? <p className="mt-2 text-sm text-muted">Sin movimientos.</p> : (
          <div className="mt-3 overflow-x-auto"><table className="table"><thead><tr><th>Fecha</th><th>Motivo</th><th>Detalle</th><th className="text-right">Cambio</th><th className="text-right">Saldo</th></tr></thead><tbody>
            {tx.map((t) => <tr key={t.id}><td className="text-muted">{fmtDate(t.createdAt, true)}</td><td>{REASON[t.reason] || t.reason}</td><td className="text-ink-2">{t.note}</td><td className={`text-right font-bold ${t.delta > 0 ? 'text-forest' : 'text-danger'}`}>{t.delta > 0 ? '+' : ''}{t.delta}</td><td className="text-right">{t.balanceAfter}</td></tr>)}
          </tbody></table></div>
        )}
      </section>

      <Modal open={Boolean(choose && pack)} onClose={() => setChoose(null)} title={pack ? `${pack.name} · ${fmtMoney(pack.priceUsd)}` : ''}>
        <p className="text-ink-2">Elige cómo pagar.</p>
        <div className="mt-4 grid gap-3">
          <button className="panel flex items-center gap-3 text-left transition hover:border-forest disabled:opacity-50" onClick={() => buy('paypal')} disabled={busy || !data.paypal.enabled}>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest-soft text-forest"><CreditCard /></span>
            <span><span className="block font-bold">PayPal o tarjeta</span><span className="block text-sm text-muted">{data.paypal.enabled ? `Pago inmediato${data.paypal.mode === 'sandbox' ? ' (modo pruebas)' : ''}. Los créditos se activan al instante.` : 'No disponible por ahora.'}</span></span>
          </button>
          <button className="panel flex items-center gap-3 text-left transition hover:border-forest" onClick={() => buy('manual')} disabled={busy}>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-sand-soft"><Landmark /></span>
            <span><span className="block font-bold">Transferencia bancaria</span><span className="block text-sm text-muted">Te enviamos las instrucciones. Activamos los créditos al confirmar el pago.</span></span>
          </button>
        </div>
      </Modal>

      <Modal open={Boolean(manual)} onClose={() => setManual(null)} title={`Pedido ${manual?.order.reference}`}>
        {manual && (
          <>
            <p className="alert alert--info flex items-center gap-2"><Check size={16} /> Pedido registrado. También te enviamos estas instrucciones por correo.</p>
            <p className="mt-4 text-ink-2">Paga <strong>{fmtMoney(manual.order.amountUsd)}</strong> e indica la referencia <strong>{manual.order.reference}</strong>:</p>
            <blockquote className="panel mt-3 whitespace-pre-wrap">{manual.instructions}</blockquote>
            <p className="mt-3 text-sm text-muted">Cuando confirmemos el pago, verás los créditos en tu cuenta y recibirás un correo.</p>
          </>
        )}
      </Modal>
    </div>
  );
}
