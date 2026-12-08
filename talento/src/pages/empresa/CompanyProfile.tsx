import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Building2, Camera, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import companyService from '../../services/companyService';
import type { MyCompany } from '../../services/companyService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Field, Input, Select, Textarea } from '../../components/ui';
import { CountrySelect } from '../../components/CountrySelect';
import { Loading } from '../../components/Loading';
import { COMPANY_SIZES } from '../../data/stack';

const ABOUT_MAX = 600;

/** Perfil público de la empresa: logo, datos y una descripción corta. Es lo que ve el junior cuando lo contactan. */
export function CompanyProfile() {
  const { refresh } = useAuth();
  const [c, setC] = useState<MyCompany | null>(null);
  const [f, setF] = useState({ name: '', country: '', website: '', size: '11-50', contactName: '', about: '' });
  const [busy, setBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  const load = (data: MyCompany) => {
    setC(data);
    setF({ name: data.name, country: data.country, website: data.website || '', size: data.size, contactName: data.contactName, about: data.about || '' });
  };
  useEffect(() => { companyService.me().then(load).catch((e) => toast.error(errorMessage(e))); }, []);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      load(await companyService.update({ ...f, website: f.website.trim() || null, about: f.about.trim() || null }));
      await refresh();
      toast.success('Perfil guardado');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const onLogo = async (file?: File) => {
    if (!file) return;
    setLogoBusy(true);
    try {
      const r = await companyService.uploadLogo(file);
      setC((s) => (s ? { ...s, logoUrl: r.logoUrl } : s));
      await refresh();
      toast.success('Logo actualizado');
    } catch (err) { toast.error(errorMessage(err)); } finally { setLogoBusy(false); if (logoRef.current) logoRef.current.value = ''; }
  };

  const removeLogo = async () => {
    setLogoBusy(true);
    try { await companyService.removeLogo(); setC((s) => (s ? { ...s, logoUrl: null } : s)); await refresh(); toast.success('Logo eliminado'); }
    catch (err) { toast.error(errorMessage(err)); } finally { setLogoBusy(false); }
  };

  if (!c) return <Loading full />;
  const missing = [!c.logoUrl && 'el logo', !c.about && 'la descripción', !c.website && 'el sitio web'].filter(Boolean) as string[];

  return (
    <div className="grid gap-6">
      <header><span className="eyebrow"><Building2 size={14} /> Empresa</span><h1 className="font-head text-3xl font-semibold">Perfil de la empresa</h1><p className="lead">Esto es lo que ve un junior cuando lo contactas. Un perfil completo recibe más respuestas.</p></header>

      {missing.length > 0 && <p className="alert alert--info">Te falta {missing.join(', ').replace(/, ([^,]*)$/, ' y $1')}.</p>}

      <form onSubmit={save} className="card card--pad-lg grid gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar src={c.logoUrl} name={c.name} size="lg" className="!rounded-2xl" />
          <div>
            <p className="font-bold">Logo</p>
            <p className="text-sm text-muted">JPG, PNG o WebP · máximo 2 MB · mejor cuadrado y con fondo liso.</p>
            <input ref={logoRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onLogo(e.target.files?.[0])} />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn btn--soft btn--sm" onClick={() => logoRef.current?.click()} disabled={logoBusy || !c.storageReady}><Camera size={16} /> {logoBusy ? 'Subiendo…' : c.logoUrl ? 'Cambiar logo' : 'Subir logo'}</button>
              {c.logoUrl && <button type="button" className="btn btn--ghost btn--sm text-danger" onClick={removeLogo} disabled={logoBusy}><Trash2 size={16} /> Quitar</button>}
            </div>
            {!c.storageReady && <p className="mt-1 text-xs text-muted">La subida de archivos no está disponible por ahora.</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre de la empresa"><Input required minLength={2} maxLength={120} value={f.name} onChange={set('name')} /></Field>
          <Field label="País"><CountrySelect required value={f.country} onChange={(country) => setF((s) => ({ ...s, country }))} /></Field>
          <Field label="Sitio web" hint="Con https://"><Input type="url" placeholder="https://tuempresa.com" value={f.website} onChange={set('website')} /></Field>
          <Field label="Tamaño"><Select value={f.size} onChange={set('size')}>{COMPANY_SIZES.map((s) => <option key={s} value={s}>{s} personas</option>)}</Select></Field>
        </div>
        <Field label="Persona de contacto" hint="Firma los correos que reciben los juniors"><Input required minLength={3} maxLength={80} value={f.contactName} onChange={set('contactName')} /></Field>

        <Field label="Sobre la empresa" hint={`${f.about.length}/${ABOUT_MAX} · qué hacen, dónde están y qué buscan en un junior`}>
          <Textarea maxLength={ABOUT_MAX} value={f.about} onChange={set('about')} placeholder="Somos un estudio de software en Santo Domingo. Hacemos apps para clínicas y buscamos juniors con ganas de aprender React y Node." />
        </Field>

        <div className="flex justify-end"><button className="btn btn--primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar perfil'}</button></div>
      </form>
    </div>
  );
}
