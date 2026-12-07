import { useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import authService from '../services/authService';
import { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Field, Input } from '../components/ui';
import { useTheme } from '../context/ThemeContext';

export function AccountPage() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await authService.changePassword(cur, next); toast.success('Contraseña actualizada'); setCur(''); setNext(''); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Cuenta</span><h1 className="font-head text-3xl font-semibold">Tu cuenta</h1></header>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card card--pad-lg">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Correo</p>
          <p className="mt-1 font-semibold">{user?.email}</p>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-muted">Apariencia</p>
          <button className="btn btn--ghost btn--sm mt-1" onClick={toggle}>{theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}</button>
        </section>
        <form onSubmit={submit} className="card card--pad-lg grid gap-4">
          <h2 className="text-xl">Cambiar contraseña</h2>
          <Field label="Contraseña actual"><Input type="password" required value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></Field>
          <Field label="Contraseña nueva" hint="Mínimo 8 caracteres."><Input type="password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></Field>
          <div className="flex justify-end"><button className="btn btn--primary" disabled={busy}>Guardar</button></div>
        </form>
      </div>
    </div>
  );
}
