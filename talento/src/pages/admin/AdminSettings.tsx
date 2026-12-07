import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { SettingRow } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Field, Input, Textarea } from '../../components/ui';
import { Loading } from '../../components/Loading';

type Pkg = { id?: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number };

export function AdminSettings() {
  const [settings, setSettings] = useState<SettingRow[] | null>(null);
  const [pkgs, setPkgs] = useState<Pkg[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    adminService.settings().then(setSettings).catch((e) => toast.error(errorMessage(e)));
    adminService.packages().then(setPkgs).catch((e) => toast.error(errorMessage(e)));
  }, []);
  if (!settings || !pkgs) return <Loading full />;

  const saveSetting = async (row: SettingRow) => { try { await adminService.saveSetting(row.key, row.value); toast.success('Guardado'); } catch (e) { toast.error(errorMessage(e)); } };
  const savePkgs = async () => { setBusy(true); try { await adminService.savePackages(pkgs); setPkgs(await adminService.packages()); toast.success('Paquetes guardados'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); } };
  const setPkg = (i: number, patch: Partial<Pkg>) => setPkgs(pkgs.map((p, j) => (i === j ? { ...p, ...patch } : p)));

  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Configuración</h1></header>
      <section className="card card--pad-lg">
        <h2 className="text-xl">Paquetes de créditos</h2>
        <p className="mt-1 text-sm text-muted">Los precios se muestran en la página principal y en la compra. Desactiva un paquete para ocultarlo sin borrar su historial.</p>
        <div className="mt-4 grid gap-3">
          {pkgs.map((p, i) => (
            <div key={p.id ?? `n${i}`} className="panel grid items-end gap-3 sm:grid-cols-[1fr_100px_120px_90px_auto_auto]">
              <Field label="Nombre"><Input value={p.name} onChange={(e) => setPkg(i, { name: e.target.value })} /></Field>
              <Field label="Créditos"><Input type="number" min={1} value={p.credits} onChange={(e) => setPkg(i, { credits: Number(e.target.value) })} /></Field>
              <Field label="Precio US$"><Input type="number" min={0} step="0.01" value={p.priceUsd} onChange={(e) => setPkg(i, { priceUsd: Number(e.target.value) })} /></Field>
              <Field label="Orden"><Input type="number" value={p.sortOrder} onChange={(e) => setPkg(i, { sortOrder: Number(e.target.value) })} /></Field>
              <label className="flex items-center gap-2 pb-2 text-sm font-semibold"><input type="checkbox" checked={p.isActive} onChange={(e) => setPkg(i, { isActive: e.target.checked })} /> Activo</label>
              <button className="btn btn--ghost btn--sm mb-1" title="Quitar" onClick={() => setPkgs(pkgs.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn--ghost btn--sm" onClick={() => setPkgs([...pkgs, { name: 'Nuevo paquete', credits: 1, priceUsd: 15, isActive: true, sortOrder: pkgs.length + 1 }])}><Plus size={14} /> Agregar paquete</button><button className="btn btn--primary btn--sm" onClick={savePkgs} disabled={busy}>Guardar paquetes</button></div>
      </section>
      <section className="card card--pad-lg">
        <h2 className="text-xl">Textos de correos y avisos</h2>
        <p className="mt-1 text-sm text-muted">Puedes usar variables entre llaves como {'{nombre}'} o {'{empresa}'} donde el texto por defecto las use. Deja vacío para volver al texto por defecto.</p>
        <div className="mt-4 grid gap-4">
          {settings.map((row, i) => (
            <div key={row.key} className="grid gap-2 border-b border-line pb-4 last:border-0">
              <Field label={row.label} hint={`Por defecto: ${row.defaultValue.slice(0, 160)}${row.defaultValue.length > 160 ? '…' : ''}`}>
                {row.multiline ? <Textarea rows={3} value={row.value} onChange={(e) => setSettings(settings.map((r, j) => (i === j ? { ...r, value: e.target.value } : r)))} /> : <Input value={row.value} onChange={(e) => setSettings(settings.map((r, j) => (i === j ? { ...r, value: e.target.value } : r)))} />}
              </Field>
              <div className="flex justify-end"><button className="btn btn--soft btn--sm" onClick={() => saveSetting(row)}>Guardar</button></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
