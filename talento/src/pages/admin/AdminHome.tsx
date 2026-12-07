import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { Metrics } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Stat, fmtMoney } from '../../components/ui';
import { Loading } from '../../components/Loading';

function Dot({ ok }: { ok: boolean }) { return <span className={`inline-block h-2.5 w-2.5 rounded-full ${ok ? 'bg-forest' : 'bg-danger'}`} />; }

export function AdminHome() {
  const [m, setM] = useState<Metrics | null>(null);
  const [ai, setAi] = useState<Awaited<ReturnType<typeof adminService.ai>> | null>(null);
  useEffect(() => {
    adminService.metrics().then(setM).catch((e) => toast.error(errorMessage(e)));
    adminService.ai().then(setAi).catch(() => undefined);
  }, []);
  if (!m) return <Loading full />;
  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Métricas</h1></header>
      <section className="card flex flex-wrap gap-5 text-sm">
        <span className="flex items-center gap-2"><Dot ok={m.services.email} /> Correo (Resend) {m.services.email ? 'configurado' : 'sin configurar: los correos se registran en el log'}</span>
        <span className="flex items-center gap-2"><Dot ok={m.services.storage} /> Archivos (R2) {m.services.storage ? 'configurado' : 'sin configurar'}</span>
        <span className="flex items-center gap-2"><Dot ok={m.services.ai} /> IA ({m.services.aiModel}) {m.services.ai ? 'configurada' : 'sin configurar'}</span>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Juniors" value={m.juniors.total} hint={`${m.juniors.verified} verificados · ${m.juniors.profilesComplete} con perfil completo`} />
        <Stat label="Evaluados" value={m.juniors.evaluated} hint={`puntaje promedio ${m.juniors.avgScore}`} />
        <Stat label="Empresas" value={m.companies.total} hint={`${m.companies.verified} verificadas`} />
        <Stat label="Exámenes" value={m.exams.total} hint={`${m.exams.last30d} en los últimos 30 días`} />
        <Stat label="Vistas de perfiles" value={m.views} />
        <Stat label="Contactos" value={m.contacts.sent} hint={`${m.contacts.accepted} aceptados · ${m.contacts.rejected} rechazados · ${m.contacts.noResponse} sin respuesta · ${m.contacts.acceptanceRate}% aceptación`} />
        <Stat label="Ingresos" value={fmtMoney(m.credits.revenueUsd)} hint={`${m.credits.ordersPaid} pedidos pagados · ${m.credits.sold} créditos vendidos`} />
        <Stat label="Pedidos pendientes" value={m.credits.pendingOrders} hint={m.credits.pendingOrders ? 'revisar en Pedidos' : undefined} />
      </div>
      {m.credits.pendingOrders > 0 && <Link to="/admin/pedidos" className="alert alert--warn block">Hay {m.credits.pendingOrders} pedido(s) por transferencia esperando confirmación.</Link>}
      {ai && (
        <section className="card card--pad-lg">
          <h2 className="text-xl">Uso de IA (últimos 30 días)</h2>
          <p className="mt-1 text-sm text-muted">Modelo {ai.model} · hoy {fmtMoney(ai.spentToday)} de {fmtMoney(ai.dailyBudget)} de presupuesto diario</p>
          {ai.last30d.length === 0 ? <p className="mt-3 text-sm text-muted">Sin llamadas todavía.</p> : (
            <div className="mt-3 overflow-x-auto"><table className="table"><thead><tr><th>Propósito</th><th className="text-right">Llamadas</th><th className="text-right">Tokens entrada</th><th className="text-right">Tokens salida</th><th className="text-right">Costo</th><th className="text-right">Errores</th></tr></thead><tbody>
              {ai.last30d.map((r) => <tr key={r.purpose}><td>{r.purpose}</td><td className="text-right">{r.calls}</td><td className="text-right">{Number(r.inputTokens).toLocaleString('es')}</td><td className="text-right">{Number(r.outputTokens).toLocaleString('es')}</td><td className="text-right">{fmtMoney(Number(r.costUsd))}</td><td className="text-right">{r.errors}</td></tr>)}
            </tbody></table></div>
          )}
        </section>
      )}
    </div>
  );
}
