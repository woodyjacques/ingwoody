import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import authService, { homeFor } from '../../services/authService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Field, Input, PasswordInput } from '../../components/ui';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setUnverified(false);
    try {
      const { user } = await authService.login(email, password);
      setSession(user);
      toast.success(`Hola de nuevo`);
      const back = params.get('volver');
      navigate(back && back.startsWith('/') ? back : homeFor(user.role), { replace: true });
    } catch (err: any) {
      if (err?.response?.data?.code === 'email_not_verified') setUnverified(true);
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try { await authService.resendVerification(email); toast.success('Te enviamos un nuevo enlace'); } catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <section className="container flex min-h-[70vh] items-center justify-center py-12">
      <form onSubmit={submit} className="card card--pad-lg reveal w-full max-w-md">
        <span className="eyebrow">Bienvenido</span>
        <h1 className="title">Entrar a Talento</h1>
        {params.get('expirada') && <p className="alert alert--warn mb-4">Tu sesión venció. Entra de nuevo.</p>}
        <div className="grid gap-4">
          <Field label="Correo"><Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></Field>
          <Field label="Contraseña"><PasswordInput required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></Field>
          {unverified && (
            <div className="alert alert--warn flex flex-wrap items-center justify-between gap-2">
              <span>Confirma tu correo para entrar.</span>
              <button type="button" className="btn btn--soft btn--sm" onClick={resend}>Reenviar enlace</button>
            </div>
          )}
          <button className="btn btn--primary btn--block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        </div>
        <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm font-semibold text-muted">
          <Link to="/recuperar" className="hover:text-forest">Olvidé mi contraseña</Link>
          <Link to="/registro" className="hover:text-forest">Crear cuenta</Link>
        </div>
      </form>
    </section>
  );
}
