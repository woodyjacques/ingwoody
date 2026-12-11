import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap, MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import authService from '../../services/authService';
import { errorMessage } from '../../services/api';
import { Field, Input, PasswordInput, Select } from '../../components/ui';
import { COMPANY_SIZES } from '../../data/stack';
import { CountrySelect } from '../../components/CountrySelect';
import { GithubField } from '../../components/GithubField';
import { emailError, isValidEmail } from '../../utils/validate';

export function RegisterChoice() {
  return (
    <section className="container py-14">
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">Crear cuenta</span>
        <h1 className="title">¿Qué estás buscando?</h1>
        <p className="lead mx-auto">Elige tu camino. Los dos son gratis para empezar.</p>
      </div>
      <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-2">
        <Link to="/registro/junior" className="card card--pad-lg transition hover:-translate-y-0.5 hover:shadow-md">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest-soft text-forest"><GraduationCap /></span>
          <h2 className="mt-4 text-2xl">Busco empleo</h2>
          <p className="mt-2 text-ink-2">Soy estudiante o recién graduado. Quiero crear mi perfil y presentar el examen técnico.</p>
        </Link>
        <Link to="/registro/empresa" className="card card--pad-lg transition hover:-translate-y-0.5 hover:shadow-md">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sand-soft"><Building2 /></span>
          <h2 className="mt-4 text-2xl">Busco talento</h2>
          <p className="mt-2 text-ink-2">Represento a una empresa y quiero encontrar desarrolladores junior ya evaluados.</p>
        </Link>
      </div>
    </section>
  );
}

/** Indicador "Paso 1 de 2" con dos barras. */
function Steps({ step, labels }: { step: 1 | 2; labels: [string, string] }) {
  return (
    <div className="steps" aria-label={`Paso ${step} de 2`}>
      {labels.map((l, i) => (
        <div key={l} className={`steps__item ${i + 1 <= step ? 'is-on' : ''}`}><span className="steps__bar" /><span className="steps__label">{i + 1}. {l}</span></div>
      ))}
    </div>
  );
}

function Sent({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const resend = async () => {
    setBusy(true);
    try { await authService.resendVerification(email); toast.success('Enlace reenviado'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <section className="container flex min-h-[60vh] items-center justify-center py-12">
      <div className="card card--pad-lg reveal w-full max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-forest-soft text-forest"><MailCheck /></span>
        <h1 className="title">Revisa tu correo</h1>
        <p className="lead mx-auto">Enviamos un enlace de confirmación a <strong>{email}</strong>. Ábrelo para activar tu cuenta. Si no lo ves, revisa la carpeta de spam.</p>
        <button className="btn btn--ghost mt-6" onClick={resend} disabled={busy}>Reenviar enlace</button>
      </div>
    </section>
  );
}

export function RegisterJunior() {
  const [f, setF] = useState({ email: '', password: '', fullName: '', country: 'República Dominicana', birthDate: '', githubUrl: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [ghOk, setGhOk] = useState(true);
  const [touched, setTouched] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    // Paso 1: el navegador ya validó los campos obligatorios.
    if (step === 1) { setStep(2); return; }
    setTouched(true);
    if (!isValidEmail(f.email)) { toast.error('Escribe un correo válido'); return; }
    if (!ghOk) { toast.error('Revisa tu usuario de GitHub'); return; }
    setBusy(true);
    try {
      await authService.registerJunior({ ...f, email: f.email.trim().toLowerCase(), githubUrl: f.githubUrl || undefined });
      window.fbq?.('track', 'CompleteRegistration', { content_name: 'junior' });
      setSent(true);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  if (sent) return <Sent email={f.email} />;
  return (
    <section className="container flex justify-center py-12">
      <form onSubmit={submit} className="card card--pad-lg reveal w-full max-w-lg">
        <span className="eyebrow"><GraduationCap size={14} /> Busco empleo</span>
        <h1 className="title">Crea tu perfil gratis</h1>
        <p className="lead mb-5">Solo para desarrolladores que hablan español y son mayores de 18 años.</p>
        <Steps step={step} labels={['Sobre ti', 'Tu cuenta']} />
        {step === 1 ? (
          <div className="grid gap-4">
            <Field label="Nombre completo" hint="Tu nombre real: así te verán las empresas."><Input required minLength={3} value={f.fullName} onChange={set('fullName')} placeholder="Ana Pérez" autoComplete="name" autoFocus /></Field>
            <Field label="País"><CountrySelect required value={f.country} onChange={(c) => setF({ ...f, country: c })} /></Field>
            <Field label="Fecha de nacimiento" hint="Solo para confirmar que eres mayor de edad. Nunca se muestra."><Input type="date" required value={f.birthDate} onChange={set('birthDate')} max={new Date(Date.now() - 18 * 365.25 * 86_400_000).toISOString().slice(0, 10)} /></Field>
            <button className="btn btn--primary btn--block">Continuar</button>
          </div>
        ) : (
          <div className="grid gap-4">
            <Field label="Correo" error={touched ? emailError(f.email) : undefined}><Input type="email" required value={f.email} onChange={set('email')} onBlur={() => setTouched(true)} placeholder="tu@correo.com" autoComplete="email" inputMode="email" aria-invalid={touched && !!emailError(f.email)} autoFocus /></Field>
            <GithubField value={f.githubUrl} onChange={(url) => setF((s) => (s.githubUrl === url ? s : { ...s, githubUrl: url }))} onValidity={setGhOk} hint="Puedes agregarlo después, pero es obligatorio para publicar tu perfil." />
            <Field label="Contraseña" hint="Mínimo 8 caracteres."><PasswordInput required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
            <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
              <button type="button" className="btn btn--ghost" onClick={() => setStep(1)}>Atrás</button>
              <button className="btn btn--primary" disabled={busy}>{busy ? 'Creando…' : 'Crear mi cuenta'}</button>
            </div>
            <p className="text-center text-xs text-muted">Al crear tu cuenta aceptas los <Link to="/terminos" className="font-bold text-forest">Términos</Link> y la <Link to="/privacidad" className="font-bold text-forest">Política de privacidad</Link>.</p>
          </div>
        )}
      </form>
    </section>
  );
}

export function RegisterCompany() {
  const [f, setF] = useState({ email: '', password: '', companyName: '', country: 'República Dominicana', website: '', size: '11-50', contactName: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [touched, setTouched] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));
  const navigate = useNavigate();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (step === 1) { setStep(2); return; }
    setTouched(true);
    if (!isValidEmail(f.email)) { toast.error('Escribe un correo válido'); return; }
    setBusy(true);
    try {
      await authService.registerCompany({ ...f, email: f.email.trim().toLowerCase(), website: f.website || undefined });
      window.fbq?.('track', 'Lead', { content_name: 'empresa' });
      setSent(true);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  if (sent) return <Sent email={f.email} />;
  return (
    <section className="container flex justify-center py-12">
      <form onSubmit={submit} className="card card--pad-lg reveal w-full max-w-lg">
        <span className="eyebrow"><Building2 size={14} /> Busco talento</span>
        <h1 className="title">Registra tu empresa</h1>
        <p className="lead mb-5">Buscar es gratis. Solo pagas por los contactos que haces.</p>
        <Steps step={step} labels={['Tu empresa', 'Tu cuenta']} />
        {step === 1 ? (
          <div className="grid gap-4">
            <Field label="Nombre de la empresa"><Input required minLength={2} value={f.companyName} onChange={set('companyName')} placeholder="Acme Software" autoComplete="organization" autoFocus /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="País"><CountrySelect required value={f.country} onChange={(c) => setF({ ...f, country: c })} /></Field>
              <Field label="Tamaño"><Select value={f.size} onChange={set('size')}>{COMPANY_SIZES.map((s) => <option key={s} value={s}>{s} personas</option>)}</Select></Field>
            </div>
            <Field label="Sitio web (opcional)"><Input type="url" value={f.website} onChange={set('website')} placeholder="https://tuempresa.com" /></Field>
            <button className="btn btn--primary btn--block">Continuar</button>
            <button type="button" className="text-center text-sm font-semibold text-muted hover:text-forest" onClick={() => navigate('/entrar')}>Ya tengo cuenta</button>
          </div>
        ) : (
          <div className="grid gap-4">
            <Field label="Persona de contacto"><Input required minLength={3} value={f.contactName} onChange={set('contactName')} placeholder="Luis Gómez" autoComplete="name" autoFocus /></Field>
            <Field label="Correo de trabajo" error={touched ? emailError(f.email) : undefined}><Input type="email" required value={f.email} onChange={set('email')} onBlur={() => setTouched(true)} placeholder="talento@tuempresa.com" autoComplete="email" inputMode="email" aria-invalid={touched && !!emailError(f.email)} /></Field>
            <Field label="Contraseña" hint="Mínimo 8 caracteres."><PasswordInput required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
            <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
              <button type="button" className="btn btn--ghost" onClick={() => setStep(1)}>Atrás</button>
              <button className="btn btn--primary" disabled={busy}>{busy ? 'Creando…' : 'Registrar empresa'}</button>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
