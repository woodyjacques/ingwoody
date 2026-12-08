import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Coins, CreditCard, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import creditsService from '../../services/creditsService';
import type { Order, PackagesResponse, Transaction } from '../../services/creditsService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { fmtDate, fmtMoney } from '../../components/ui';
import { Loading } from '../../components/Loading';

const STATUS: Record<string, string> = { pending: 'Pago pendiente', paid: 'Pagada', cancelled: 'Cancelada' };
const REASON: Record<string, string> = { purchase: 'Compra', contact: 'Contacto', application: 'Postulación', refund: 'Devolución', admin: 'Ajuste', welcome: 'Bienvenida' };

/** Créditos: la misma pantalla para empresas (contactar) y juniors (postularse). */
export function CreditsPage({ kind }: { kind: 'company' | 'junior' }) {
  const { user, refresh } = useAuth();
  const isJunior = kind === 'junior';
  const balance = (isJunior ? user?.junior?.credits : user?.company?.credits) ?? 0;
  const unit = isJunior ? 'postulación' : 'contacto';
  const [data, setData] = useState<PackagesResponse | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tx, setTx] = useState<Transaction[]>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const [tab, setTab] = useState<'comprar' | 'compras' | 'movimientos'>('comprar');
  const [params, setParams] = useSearchParams();

  const load = async () => {
    const [d, o, t] = await Promise.all([creditsService.packages(kind), creditsService.orders(), creditsService.transactions()]);
    setData(d); setOrders(o); setTx(t);
  };
  useEffect(() => { load().catch((e) => toast.error(errorMessage(e))); }, []);

  // Regreso de PayPal: ?orden=ID&estado=aprobado → capturamos el pago.
  useEffect(() => {
    const id = Number(params.get('orden'));
    const estado = params.get('estado');
    if (!id || !estado) return;
    setParams({}, { replace: true });
    if (estado === 'cancelado') { creditsService.cancel(id).catch(() => undefined).finally(() => load()); toast('Pago cancelado. Puedes comprar cuando quieras.', { icon: 'ℹ️' }); setTab('compras'); return; }
    const t = toast.loading('Confirmando tu pago con PayPal…');
    creditsService.capture(id).then(async (r) => { toast.dismiss(t); toast.success(r.alreadyPaid ? 'Esta compra ya estaba confirmada' : `¡Listo! ${r.order.credits} créditos agregados`); await refresh(); await load(); setTab('movimientos'); }).catch((e) => { toast.dismiss(t); toast.error(errorMessage(e)); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Compra directa: se crea el pago y vamos a PayPal de una vez.
  const buy = async (packageId: number) => {
    setBusy(packageId);
    try {
      const r = await creditsService.createOrder(packageId);
      if (r.approveUrl) location.href = r.approveUrl; else toast.error('PayPal no devolvió el enlace de pago');
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(null); }
  };

  const cancel = async (id: number) => {
    try { await creditsService.cancel(id); toast.success('Compra cancelada'); await load(); } catch (e) { toast.error(errorMessage(e)); }
  };

  if (!data) return <Loading full />;

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><span className="eyebrow"><Coins size={14} /> Créditos</span><h1 className="font-head text-3xl font-semibold">Tienes {balance} crédito{balance === 1 ? '' : 's'}</h1><p className="lead">1 crédito = 1 {unit}. No vencen. {isJunior ? 'Si la empresa no responde a tu postulación en el plazo, se te devuelve.' : 'Si el candidato no responde en 48 h, se devuelve.'}</p></div>
      </header>

      <nav className="tabs" aria-label="Secciones de créditos">
        <button className={`tab ${tab === 'comprar' ? 'is-active' : ''}`} onClick={() => setTab('comprar')}>Comprar créditos</button>
        <button className={`tab ${tab === 'compras' ? 'is-active' : ''}`} onClick={() => setTab('compras')}>Compras{orders.length ? ` (${orders.length})` : ''}</button>
        <button className={`tab ${tab === 'movimientos' ? 'is-active' : ''}`} onClick={() => setTab('movimientos')}>Movimientos</button>
      </nav>

      {tab === 'comprar' && <>
      <div className="grid gap-4 md:grid-cols-3">
        {data.packages.map((p) => (
          <div key={p.id} className={`card flex flex-col ${p.sortOrder === 2 ? 'border-forest' : ''}`}>
            {p.sortOrder === 2 && <span className="chip chip--on mb-2 self-start">Más elegido</span>}
            <p className="font-head text-2xl font-semibold">{p.name}</p>
            <p className="mt-1 font-head text-4xl font-semibold text-forest">{fmtMoney(p.priceUsd)}</p>
            <p className="text-sm text-muted">{fmtMoney(p.priceUsd / p.credits)} por {unit}</p>
            <div className="mt-auto pt-4"><button className="btn btn--primary btn--sm w-full" onClick={() => buy(p.id)} disabled={busy !== null || !data.paypal.enabled}><ShoppingCart size={16} /> {busy === p.id ? 'Abriendo PayPal…' : 'Comprar'}</button></div>
          </div>
        ))}
      </div>
      {data.welcomeCredits > 0 && <p className="-mt-3 text-sm text-muted">Al confirmar el correo, cada cuenta nueva recibe {data.welcomeCredits} créditos de regalo (una sola vez).</p>}
      <p className="-mt-3 flex items-center gap-2 text-sm text-muted"><CreditCard size={16} /> {data.paypal.enabled ? `Pago seguro con PayPal o tarjeta${data.paypal.mode === 'sandbox' ? ' (modo pruebas)' : ''}. Los créditos se activan al instante.` : 'Los pagos no están disponibles por ahora.'}</p>
      </>}

      {tab === 'compras' && <section className="card card--pad-lg">
        <h2 className="text-xl">Compras</h2>
        {orders.length === 0 ? <p className="mt-2 text-sm text-muted">Aún no has comprado créditos.</p> : (
          <div className="mt-3 overflow-x-auto"><table className="table"><thead><tr><th>Referencia</th><th>Paquete</th><th>Monto</th><th>Estado</th><th>Fecha</th><th></th></tr></thead><tbody>
            {orders.map((o) => <tr key={o.id}><td className="font-semibold">{o.reference}</td><td>{o.packageName}</td><td>{fmtMoney(o.amountUsd)}</td><td>{STATUS[o.status]}</td><td className="text-muted">{fmtDate(o.createdAt)}</td><td className="text-right">
              {o.status === 'pending' && <button className="btn btn--ghost btn--sm ml-1" onClick={() => cancel(o.id)}>Cancelar</button>}
            </td></tr>)}
          </tbody></table></div>
        )}
      </section>}

      {tab === 'movimientos' && <section className="card card--pad-lg">
        <h2 className="text-xl">Movimientos de créditos</h2>
        {tx.length === 0 ? <p className="mt-2 text-sm text-muted">Sin movimientos.</p> : (
          <div className="mt-3 overflow-x-auto"><table className="table"><thead><tr><th>Fecha</th><th>Motivo</th><th>Detalle</th><th className="text-right">Cambio</th><th className="text-right">Saldo</th></tr></thead><tbody>
            {tx.map((t) => <tr key={t.id}><td className="text-muted">{fmtDate(t.createdAt, true)}</td><td>{REASON[t.reason] || t.reason}</td><td className="text-ink-2">{t.note}</td><td className={`text-right font-bold ${t.delta > 0 ? 'text-forest' : 'text-danger'}`}>{t.delta > 0 ? '+' : ''}{t.delta}</td><td className="text-right">{t.balanceAfter}</td></tr>)}
          </tbody></table></div>
        )}
      </section>}
    </div>
  );
}

export function CompanyCredits() { return <CreditsPage kind="company" />; }
export function JuniorCredits() { return <CreditsPage kind="junior" />; }
