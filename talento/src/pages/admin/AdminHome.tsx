import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { Metrics } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Stat, fmtMoney } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { DataCard, Field as F, Fields } from '../../components/DataCard';

const PROVIDER_LABEL: Record<'gmail' | 'resend', string> = { gmail: 'Gmail', resend: 'Resend' };
function Dot({ ok }: { ok: boolean }) { return <span className={`inline-block h-2.5 w-2.5 rounded-full ${ok ? 'bg-forest' : 'bg-danger'}`} />; }

const AI_PURPOSE: Record<string, string> = { questions: 'Preguntas del examen', grade: 'Calificación', cv: 'Lectura de CV', review: 'Revisión de perfiles y vacantes', other: 'Otros' };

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
        <span className="flex items-center gap-2"><Dot ok={m.services.email} /> Correo {m.services.email ? `por ${m.services.emailUsage.map((u) => PROVIDER_LABEL[u.provider]).join(' y ')}` : 'sin configurar: los correos se registran en el log'}</span>
        {m.services.emailUsage.map((u) => (
          <span key={u.provider} className="flex items-center gap-2 pl-5 text-xs text-[var(--muted)]">
            <Dot ok={u.available} /> {PROVIDER_LABEL[u.provider]}: {u.sentToday}/{u.dailyLimit || '∞'} hoy · {u.sentMonth}/{u.monthlyLimit || '∞'} este mes{u.available ? '' : ' · en pausa, se usa el otro'}
          </span>
        ))}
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
        <Stat label="Ingresos" value={fmtMoney(m.credits.revenueUsd)} hint={`${m.credits.ordersPaid} compras pagadas · ${m.credits.sold} créditos vendidos`} />
        <Stat label="Pagos pendientes" value={m.credits.pendingOrders} hint={m.credits.pendingOrders ? 'revisar en Pagos' : undefined} />
        <Stat label="Perfiles por revisar" value={m.review.juniorsPending + m.review.companiesPending} hint={`${m.review.juniorsPending} juniors · ${m.review.companiesPending} empresas · ${m.review.jobsPending} vacantes · ${m.review.juniorsRejected + m.review.companiesRejected + m.review.jobsRejected} rechazados por la IA`} />
        <Stat label="Posibles duplicados" value={m.review.duplicatesPending} hint="cuentas que esperan tu decisión" />
        <Stat label="Vacantes abiertas" value={m.jobs.open} hint={`${m.jobs.applications} postulaciones · ${m.jobs.accepted} aceptadas`} />
      </div>
      {m.credits.pendingOrders > 0 && <Link to="/admin/pagos" className="alert alert--warn block">Hay {m.credits.pendingOrders} pago(s) de PayPal sin completar.</Link>}
      {ai && (
        <section className="card card--pad-lg">
          <h2 className="text-xl">Uso de IA (últimos 30 días)</h2>
          <p className="mt-1 text-sm text-muted">Modelo {ai.model} · hoy {fmtMoney(ai.spentToday)} de {fmtMoney(ai.dailyBudget)} de presupuesto diario</p>
          {ai.last30d.length === 0 ? <p className="mt-3 text-sm text-muted">Sin llamadas todavía.</p> : (
            <div className="mt-4 grid gap-4 grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
              {ai.last30d.map((r) => (
                <DataCard key={r.purpose} title={AI_PURPOSE[r.purpose] || r.purpose} badges={Number(r.errors) > 0 ? <span className="chip chip--danger">{r.errors} errores</span> : <span className="chip chip--ok">Sin errores</span>}>
                  <Fields cols={3}>
                    <F label="Llamadas">{r.calls}</F>
                    <F label="Costo">{fmtMoney(Number(r.costUsd))}</F>
                    <F label="Tokens">{Number(r.inputTokens).toLocaleString('es')} → {Number(r.outputTokens).toLocaleString('es')}</F>
                  </Fields>
                </DataCard>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
