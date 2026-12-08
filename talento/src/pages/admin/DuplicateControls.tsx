import { useState } from 'react';
import toast from 'react-hot-toast';
import { Users } from 'lucide-react';
import adminService from '../../services/adminService';
import { errorMessage } from '../../services/api';

/** Alerta de cuenta repetida: lista las coincidencias y deja descartarla (regala la bienvenida) o volver a comprobar. */
export function DuplicateChip({ duplicates }: { duplicates: string[] }) {
  if (!duplicates?.length) return null;
  return <span className="chip chip--danger" title={duplicates.join(' · ')}><Users size={12} /> Posible duplicado</span>;
}

export function DuplicateActions({ userId, duplicates, onChanged }: { userId: number; duplicates: string[]; onChanged: () => void | Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok: (r: any) => string) => {
    setBusy(true);
    try { const r = await fn(); toast.success(ok(r)); await onChanged(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  if (!duplicates?.length) {
    return <button className="btn btn--ghost btn--sm" disabled={busy} onClick={() => run(() => adminService.checkDuplicates(userId), (r) => (r.duplicates.length ? `Se encontraron ${r.duplicates.length} coincidencias` : 'Sin coincidencias'))}>Buscar duplicados</button>;
  }
  return (
    <div className="alert alert--danger grid gap-2 text-sm">
      <p className="font-bold">Esta cuenta coincide con otra. No recibió créditos de bienvenida y su perfil espera tu decisión.</p>
      <ul className="list-disc pl-5">{duplicates.map((d) => <li key={d}>{d}</li>)}</ul>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => { if (confirm('¿Confirmas que no es una cuenta repetida? Recibirá los créditos de bienvenida y la IA revisará su perfil.')) run(() => adminService.clearDuplicates(userId), (r) => (r.welcomeCredits ? `Alerta descartada · ${r.welcomeCredits} créditos de bienvenida entregados` : 'Alerta descartada')); }}>No es duplicado</button>
        <button className="btn btn--ghost btn--sm" disabled={busy} onClick={() => run(() => adminService.checkDuplicates(userId), (r) => `Comprobado: ${r.duplicates.length} coincidencia${r.duplicates.length === 1 ? '' : 's'}`)}>Volver a comprobar</button>
      </div>
      <p className="text-xs">Si sí es repetida, usa Suspender o Eliminar cuenta.</p>
    </div>
  );
}
