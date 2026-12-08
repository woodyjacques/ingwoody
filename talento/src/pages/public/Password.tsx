import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import authService from '../../services/authService';
import { errorMessage } from '../../services/api';
import { Field, Input, PasswordInput } from '../../components/ui';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await authService.forgotPassword(email); setDone(true); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <section className="container flex min-h-[60vh] items-center justify-center py-12">
      <form onSubmit={submit} className="card card--pad-lg w-full max-w-md">
        <h1 className="title">Recuperar contraseña</h1>
        {done ? (
          <p className="alert alert--info">Si el correo existe, te enviamos un enlace para cambiar la contraseña. Vence en 2 horas.</p>
        ) : (
          <div className="grid gap-4">
            <p className="lead">Escribe tu correo y te mandamos un enlace.</p>
            <Field label="Correo"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <button className="btn btn--primary btn--block" disabled={busy}>Enviar enlace</button>
          </div>
        )}
        <Link to="/entrar" className="mt-5 block text-center text-sm font-semibold text-muted hover:text-forest">Volver a entrar</Link>
      </form>
    </section>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await authService.resetPassword(token, password); toast.success('Contraseña actualizada'); navigate('/entrar'); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <section className="container flex min-h-[60vh] items-center justify-center py-12">
      <form onSubmit={submit} className="card card--pad-lg w-full max-w-md">
        <h1 className="title">Nueva contraseña</h1>
        <div className="grid gap-4">
          <Field label="Contraseña nueva" hint="Mínimo 8 caracteres."><PasswordInput required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></Field>
          <button className="btn btn--primary btn--block" disabled={busy || !token}>Guardar</button>
        </div>
      </form>
    </section>
  );
}
