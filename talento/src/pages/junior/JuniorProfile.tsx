import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Camera, Check, Eye, EyeOff, FileText, Sparkles, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import juniorService from '../../services/juniorService';
import type { MyProfile } from '../../services/juniorService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Field, Input, Textarea, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { Stepper } from '../../components/Stepper';
import { STACK_OPTIONS, stackLabel } from '../../data/stack';
import { CountrySelect } from '../../components/CountrySelect';
import { GithubField } from '../../components/GithubField';

/** Pasos del perfil; el hash de la URL (#foto, #enlaces, #stack, #cv) abre uno directamente. */
const STEP_IDS = ['foto', 'enlaces', 'stack', 'cv'] as const;
const stepFromHash = (hash: string) => Math.max(0, STEP_IDS.indexOf(hash.replace('#', '') as typeof STEP_IDS[number]));

export function JuniorProfilePage() {
  const [p, setP] = useState<MyProfile | null>(null);
  const [f, setF] = useState({ fullName: '', country: '', stack: [] as string[], stackOther: '', githubUrl: '', linkedinUrl: '', bio: '' });
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [cvBusy, setCvBusy] = useState(false);
  const [ghOk, setGhOk] = useState(true);
  const location = useLocation();
  const [step, setStep] = useState(() => stepFromHash(location.hash));
  const photoRef = useRef<HTMLInputElement>(null);
  const cvRef = useRef<HTMLInputElement>(null);
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const load = (data: MyProfile) => {
    setP(data);
    setF({ fullName: data.fullName, country: data.country, stack: data.stack || [], stackOther: data.stackOther || '', githubUrl: data.githubUrl || '', linkedinUrl: data.linkedinUrl || '', bio: data.bio || '' });
  };
  useEffect(() => { juniorService.me().then(load).catch((e) => toast.error(errorMessage(e))); }, []);
  useEffect(() => { if (location.hash) setStep(stepFromHash(location.hash)); }, [location.hash]);

  if (!p) return <Loading full />;

  const steps = [
    { id: 'foto', label: 'Foto y datos', done: Boolean(p.photoUrl && p.fullName && p.country) },
    { id: 'enlaces', label: 'Enlaces', done: Boolean(p.githubUrl) },
    { id: 'stack', label: 'Stack y bio', done: Boolean(p.stack?.length && p.bio) },
    { id: 'cv', label: 'CV', done: Boolean(p.cvUrl) },
  ];
  const go = (i: number) => { setStep(Math.min(Math.max(i, 0), steps.length - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const toggle = (k: string) => setF((s) => ({ ...s, stack: s.stack.includes(k) ? s.stack.filter((x) => x !== k) : s.stack.length >= 15 ? s.stack : [...s.stack, k] }));

  /** Guarda los datos del formulario y, si va bien, avanza al paso siguiente. */
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (step === 1 && !ghOk) { toast.error('Revisa tu usuario de GitHub'); return; }
    setBusy(true);
    try {
      load(await juniorService.update({ ...f, stackOther: f.stackOther, githubUrl: f.githubUrl, linkedinUrl: f.linkedinUrl, bio: f.bio }));
      await refresh();
      toast.success('Guardado');
      if (step < steps.length - 1) go(step + 1);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const onPhoto = async (file?: File) => {
    if (!file) return;
    setPhotoBusy(true);
    try { const r = await juniorService.uploadPhoto(file); setP((s) => (s ? { ...s, photoUrl: r.photoUrl, photoKey: 'ok', missing: s.missing.filter((m) => m !== 'foto') } : s)); await refresh(); toast.success('Foto actualizada'); }
    catch (err) { toast.error(errorMessage(err)); } finally { setPhotoBusy(false); if (photoRef.current) photoRef.current.value = ''; }
  };

  const onCv = async (file?: File) => {
    if (!file) return;
    setCvBusy(true);
    const t = toast.loading('Subiendo y analizando tu CV con IA…');
    try {
      const r = await juniorService.uploadCv(file);
      load(await juniorService.me());
      toast.dismiss(t);
      if (r.cvSummary) toast.success('CV analizado: revisa las sugerencias');
      else if (!r.textExtracted) toast('CV guardado. No pudimos leer el texto del PDF (¿es una imagen escaneada?).', { icon: '⚠️' });
      else toast.success('CV guardado');
    } catch (err) { toast.dismiss(t); toast.error(errorMessage(err)); } finally { setCvBusy(false); if (cvRef.current) cvRef.current.value = ''; }
  };

  const toggleVisibility = async () => {
    try { const r = await juniorService.setVisibility(!p.isPublic); setP({ ...p, isPublic: r.isPublic }); toast.success(r.isPublic ? 'Tu perfil es visible' : 'Tu perfil está oculto'); } catch (err) { toast.error(errorMessage(err)); }
  };

  const nav = (
    <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-4">
      <button type="button" className="btn btn--ghost" onClick={() => go(step - 1)} disabled={step === 0}><ArrowLeft size={16} /> Atrás</button>
      {step < steps.length - 1
        ? <button className="btn btn--primary" disabled={busy}>{busy ? 'Guardando…' : <>Guardar y continuar <ArrowRight size={16} /></>}</button>
        : <button type="button" className="btn btn--primary" onClick={() => navigate('/junior')}><Check size={16} /> Terminar</button>}
    </div>
  );

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><span className="eyebrow">Mi perfil</span><h1 className="font-head text-3xl font-semibold">Completa tu perfil</h1><p className="lead">Paso {step + 1} de {steps.length}. Puedes volver a cualquier paso cuando quieras.</p></div>
        <button className={`btn btn--sm ${p.isPublic ? 'btn--ghost' : 'btn--soft'}`} onClick={toggleVisibility}>{p.isPublic ? <><Eye size={16} /> Visible</> : <><EyeOff size={16} /> Oculto</>}</button>
      </header>

      {!p.storageReady && <p className="alert alert--warn">La subida de archivos (foto, CV) estará disponible cuando se configure el almacenamiento.</p>}

      <Stepper steps={steps} current={step} onSelect={go} />

      {step === 0 && (
        <form onSubmit={save} className="card card--pad-lg grid gap-5">
          <div><h2 className="text-xl">Foto y datos básicos</h2><p className="mt-1 text-sm text-muted">Lo primero que ve una empresa: tu cara y tu nombre.</p></div>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar src={p.photoUrl} name={p.fullName} size="lg" />
            <div>
              <p className="font-bold">Foto de perfil</p>
              <p className="text-sm text-muted">JPG, PNG o WebP · máximo 2 MB · de frente y con buena luz.</p>
              <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
              <button type="button" className="btn btn--soft btn--sm mt-2" onClick={() => photoRef.current?.click()} disabled={photoBusy || !p.storageReady}><Camera size={16} /> {photoBusy ? 'Subiendo…' : p.photoUrl ? 'Cambiar foto' : 'Subir foto'}</button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre completo"><Input required minLength={3} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
            <Field label="País"><CountrySelect required value={f.country} onChange={(c) => setF({ ...f, country: c })} /></Field>
          </div>
          {nav}
        </form>
      )}

      {step === 1 && (
        <form onSubmit={save} className="card card--pad-lg grid gap-5">
          <div><h2 className="text-xl">Enlaces</h2><p className="mt-1 text-sm text-muted">Tu GitHub es obligatorio para publicar el perfil; LinkedIn es opcional.</p></div>
          <GithubField value={f.githubUrl} onChange={(url) => setF((s) => (s.githubUrl === url ? s : { ...s, githubUrl: url }))} onValidity={setGhOk} hint="Obligatorio para publicar tu perfil." />
          <Field label="LinkedIn (opcional)"><Input type="url" placeholder="https://linkedin.com/in/usuario" value={f.linkedinUrl} onChange={(e) => setF({ ...f, linkedinUrl: e.target.value })} /></Field>
          {nav}
        </form>
      )}

      {step === 2 && (
        <form onSubmit={save} className="card card--pad-lg grid gap-5">
          <div><h2 className="text-xl">Stack y bio</h2><p className="mt-1 text-sm text-muted">Con tu stack generamos las preguntas del examen.</p></div>
          <div>
            <p className="field__label">Tu stack <span className="text-muted">({f.stack.length}/15)</span></p>
            <p className="field__hint mb-2">Elige lo que sabes usar.</p>
            <div className="flex flex-wrap gap-1.5">
              {STACK_OPTIONS.map((k) => <button type="button" key={k} className={`chip ${f.stack.includes(k) ? 'chip--on' : ''}`} onClick={() => toggle(k)} aria-pressed={f.stack.includes(k)}>{stackLabel(k)}</button>)}
            </div>
          </div>
          <Field label="Otras tecnologías (texto libre)"><Input placeholder="Ej.: Prisma, Socket.io, Unity" value={f.stackOther} onChange={(e) => setF({ ...f, stackOther: e.target.value })} /></Field>
          <Field label="Bio corta" hint={`${f.bio.length}/600 · qué te apasiona, qué buscas, qué has construido.`}><Textarea maxLength={600} rows={5} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
          {nav}
        </form>
      )}

      {step === 3 && (
        <section id="cv" className="card card--pad-lg grid gap-5">
          <div><h2 className="flex items-center gap-2 text-xl"><FileText size={20} /> CV en PDF</h2><p className="mt-1 text-sm text-muted">La IA lo lee, extrae tu stack y proyectos y te da 3 sugerencias de mejora. Solo PDF, máximo 5 MB.</p></div>
          <input ref={cvRef} type="file" accept="application/pdf" className="hidden" onChange={(e) => onCv(e.target.files?.[0])} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn--primary" onClick={() => cvRef.current?.click()} disabled={cvBusy || !p.storageReady}><Upload size={16} /> {cvBusy ? 'Analizando…' : p.cvUrl ? 'Reemplazar CV' : 'Subir CV'}</button>
            {p.cvUrl && <a className="btn btn--ghost" href={p.cvUrl} target="_blank" rel="noreferrer">Ver PDF</a>}
          </div>
          {p.cvSummary && (
            <div className="grid gap-3">
              <div className="panel">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-forest"><Sparkles size={14} /> Sugerencias de la IA</p>
                <ol className="mt-2 grid gap-2 text-sm text-ink-2">{p.cvSummary.suggestions.map((s, i) => <li key={i} className="flex gap-2"><span className="font-bold text-forest">{i + 1}.</span>{s}</li>)}</ol>
              </div>
              <details className="text-sm text-ink-2"><summary className="cursor-pointer font-bold text-forest">Ver resumen extraído</summary><p className="mt-2">{p.cvSummary.summary}</p><p className="mt-2"><strong>Experiencia:</strong> {p.cvSummary.experience}</p><p className="mt-1"><strong>Formación:</strong> {p.cvSummary.education}</p></details>
            </div>
          )}
          {nav}
        </section>
      )}

      <section className="card">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Datos privados</p>
        <p className="mt-1 text-sm text-ink-2">Tu correo y tu fecha de nacimiento nunca se muestran. Las empresas solo reciben tu correo si aceptas un contacto.</p>
        <p className="mt-2 text-xs text-muted">Miembro desde {fmtDate(p.createdAt)}</p>
      </section>
    </div>
  );
}
