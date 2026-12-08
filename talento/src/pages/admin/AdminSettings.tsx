import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import type { SettingRow } from '../../services/adminService';
import { errorMessage } from '../../services/api';
import { Field, Input, Textarea } from '../../components/ui';
import { Loading } from '../../components/Loading';

type Pkg = { id?: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number; audience: 'company' | 'junior' };
const AUDIENCES: Array<{ key: 'company' | 'junior'; title: string; hint: string; unit: string }> = [
  { key: 'company', title: 'Paquetes para empresas', hint: '1 crédito = 1 contacto. Se muestran en la portada y en la compra de la empresa.', unit: 'contacto' },
  { key: 'junior', title: 'Paquetes para juniors', hint: '1 crédito = 1 postulación. Pueden ser más baratos que los de empresas.', unit: 'postulación' },
];

/** Pestañas de textos: cada una agrupa claves por prefijo para no tener un formulario interminable. */
const TEXT_TABS: Array<{ id: string; label: string; hint: string; match: (key: string) => boolean }> = [
  { id: 'general', label: 'Generales', hint: 'Aviso de la portada, firma de los correos y mensaje que ve la empresa al contactar.', match: (k) => k.startsWith('site.') || k === 'email.signature' || k.startsWith('contact.') },
  { id: 'registro', label: 'Registro', hint: 'Correos de verificación y de bienvenida.', match: (k) => k.startsWith('email.verification.') || k.startsWith('email.welcome.') },
  { id: 'contactos', label: 'Contactos', hint: 'Correos del flujo de contacto entre empresa y junior.', match: (k) => ['email.contact.', 'email.reminder.', 'email.accepted.', 'email.rejected.', 'email.noresponse.', 'email.zerocredits.'].some((p) => k.startsWith(p)) },
  { id: 'compras', label: 'Compras', hint: 'Correos de compras de créditos.', match: (k) => k.startsWith('email.order.') },
  { id: 'examen', label: 'Examen', hint: 'Reglas generales del examen y su correo de resultado. La espera para repetir se puede cambiar por persona desde la ficha de cada junior.', match: (k) => k.startsWith('exam.') || k.startsWith('email.exam.') },
];

export function AdminSettings() {
  const [settings, setSettings] = useState<SettingRow[] | null>(null);
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [pkgs, setPkgs] = useState<Pkg[] | null>(null);
  const [aud, setAud] = useState<'company' | 'junior'>('company');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('paquetes');
  useEffect(() => {
    adminService.settings().then((rows) => { setSettings(rows); setSaved(Object.fromEntries(rows.map((r) => [r.key, r.value]))); }).catch((e) => toast.error(errorMessage(e)));
    adminService.packages().then(setPkgs).catch((e) => toast.error(errorMessage(e)));
  }, []);

  const current = TEXT_TABS.find((t) => t.id === tab);
  const rows = useMemo(() => (settings && current ? settings.filter((r) => current.match(r.key)) : []), [settings, current]);
  // Claves que no encajan en ninguna pestaña caen en "Generales" para que nada quede oculto.
  const orphan = useMemo(() => (settings ? settings.filter((r) => !TEXT_TABS.some((t) => t.match(r.key))) : []), [settings]);
  const visible = tab === 'general' ? [...rows, ...orphan] : rows;
  const dirty = visible.filter((r) => r.value !== saved[r.key]);

  if (!settings || !pkgs) return <Loading full />;

  const setRow = (key: string, value: string) => setSettings(settings.map((r) => (r.key === key ? { ...r, value } : r)));
  const saveTexts = async () => {
    setBusy(true);
    try {
      await Promise.all(dirty.map((r) => adminService.saveSetting(r.key, r.value)));
      setSaved({ ...saved, ...Object.fromEntries(dirty.map((r) => [r.key, r.value])) });
      toast.success(dirty.length === 1 ? 'Texto guardado' : `${dirty.length} textos guardados`);
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const savePkgs = async () => { setBusy(true); try { await adminService.savePackages(pkgs); setPkgs(await adminService.packages()); toast.success('Paquetes guardados'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); } };
  const setPkg = (i: number, patch: Partial<Pkg>) => setPkgs(pkgs.map((p, j) => (i === j ? { ...p, ...patch } : p)));

  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Configuración</h1></header>

      <nav className="tabs" aria-label="Secciones de configuración">
        <button className={`tab ${tab === 'paquetes' ? 'is-active' : ''}`} onClick={() => setTab('paquetes')}>Paquetes</button>
        {TEXT_TABS.map((t) => <button key={t.id} className={`tab ${tab === t.id ? 'is-active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </nav>

      {tab === 'paquetes' ? (
        <section className="card card--pad-lg">
          <h2 className="text-xl">Paquetes de créditos</h2>
          <p className="mt-1 text-sm text-muted">Listas separadas para empresas y juniors, cada una con sus precios. Los créditos de bienvenida son los del paquete N de cada lista (ajuste en General). Desactiva un paquete para ocultarlo sin borrar su historial.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {AUDIENCES.map((a) => <button key={a.key} className={`btn btn--sm ${aud === a.key ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setAud(a.key)}>{a.key === 'company' ? 'Empresas' : 'Juniors'} ({pkgs.filter((x) => x.audience === a.key).length})</button>)}
          </div>
          {AUDIENCES.filter((a) => a.key === aud).map((aud) => (
          <div key={aud.key} className="mt-4">
            <h3 className="text-lg">{aud.title}</h3>
            <p className="text-sm text-muted">{aud.hint}</p>
            <div className="mt-3 grid gap-3">
            {pkgs.map((p, i) => ({ p, i })).filter(({ p }) => p.audience === aud.key).map(({ p, i }) => (
              <div key={p.id ?? `n${i}`} className="panel grid items-end gap-3 sm:grid-cols-[1fr_100px_120px_90px_auto_auto]">
                <Field label="Nombre"><Input value={p.name} onChange={(e) => setPkg(i, { name: e.target.value })} /></Field>
                <Field label="Créditos"><Input type="number" min={1} value={p.credits} onChange={(e) => setPkg(i, { credits: Number(e.target.value) })} /></Field>
                <Field label="Precio US$"><Input type="number" min={0} step="0.01" value={p.priceUsd} onChange={(e) => setPkg(i, { priceUsd: Number(e.target.value) })} /></Field>
                <Field label="Orden"><Input type="number" value={p.sortOrder} onChange={(e) => setPkg(i, { sortOrder: Number(e.target.value) })} /></Field>
                <label className="flex items-center gap-2 pb-2 text-sm font-semibold"><input type="checkbox" checked={p.isActive} onChange={(e) => setPkg(i, { isActive: e.target.checked })} /> Activo</label>
                <button className="btn btn--ghost btn--icon mb-1" title="Quitar" aria-label="Quitar paquete" onClick={() => setPkgs(pkgs.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
              </div>
            ))}
            </div>
            <button className="btn btn--ghost btn--sm mt-3" onClick={() => setPkgs([...pkgs, { name: `Nuevo paquete (${aud.unit})`, credits: 1, priceUsd: aud.key === 'junior' ? 5 : 15, isActive: true, sortOrder: pkgs.filter((x) => x.audience === aud.key).length + 1, audience: aud.key }])}><Plus size={14} /> Agregar paquete</button>
          </div>
          ))}
          <div className="mt-6 flex justify-end">
            <button className="btn btn--primary" onClick={savePkgs} disabled={busy}>Guardar</button>
          </div>
        </section>
      ) : (
        <section className="card card--pad-lg">
          <h2 className="text-xl">{current?.label}</h2>
          <p className="mt-1 text-sm text-muted">{current?.hint} Puedes usar variables entre llaves como {'{name}'} o {'{company}'} donde el texto por defecto las use. Deja vacío para volver al texto por defecto.</p>
          <div className="mt-4 grid gap-4">
            {visible.map((row) => (
              <div key={row.key}>
                <Field label={row.label} hint={row.defaultValue ? `Por defecto: ${row.defaultValue.slice(0, 160)}${row.defaultValue.length > 160 ? '…' : ''}` : undefined}>
                  {row.multiline ? <Textarea rows={4} className="w-full" value={row.value} onChange={(e) => setRow(row.key, e.target.value)} />
                    : row.number ? <Input type="number" min={0} step={1} inputMode="numeric" value={row.value} onChange={(e) => setRow(row.key, e.target.value)} />
                    : <Input value={row.value} onChange={(e) => setRow(row.key, e.target.value)} />}
                </Field>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <span className="text-sm text-muted">{dirty.length ? `${dirty.length} cambio${dirty.length > 1 ? 's' : ''} sin guardar` : 'Sin cambios'}</span>
            <button className="btn btn--primary" onClick={saveTexts} disabled={busy || !dirty.length}>Guardar</button>
          </div>
        </section>
      )}
    </div>
  );
}
