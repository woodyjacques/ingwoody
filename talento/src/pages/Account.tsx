import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import authService from '../services/authService';
import juniorService from '../services/juniorService';
import { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Field, Input, Modal, PasswordInput } from '../components/ui';
import { emailError, isValidEmail } from '../utils/validate';

/** Un solo formulario: correo (editable para el admin) y, si se marca, cambio de contraseña con la actual para confirmar. */
export function AccountPage() {
  const { user, setSession, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const [email, setEmail] = useState(user?.email || '');
  const [changePwd, setChangePwd] = useState(false);
  const [next, setNext] = useState('');
  const [cur, setCur] = useState('');
  const [busy, setBusy] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [delText, setDelText] = useState('');

  const emailChanged = isAdmin && email.trim().toLowerCase() !== (user?.email || '');
  const wantsPwd = changePwd && next.length > 0;
  const dirty = emailChanged || wantsPwd;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (emailChanged && !isValidEmail(email)) { toast.error('Escribe un correo válido'); return; }
    if (wantsPwd && !cur) { toast.error('Escribe tu contraseña actual para cambiarla'); return; }
    if (wantsPwd && next.length < 8) { toast.error('La contraseña nueva debe tener al menos 8 caracteres'); return; }
    setBusy(true);
    try {
      const r = await authService.updateAccount({ currentPassword: wantsPwd ? cur : undefined, email: emailChanged ? email.trim().toLowerCase() : undefined, newPassword: wantsPwd ? next : undefined });
      setSession(r.user);
      toast.success(r.message);
      setCur(''); setNext(''); setChangePwd(false);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const removeAccount = async () => {
    try { await juniorService.deleteAccount(); logout(); toast.success('Cuenta eliminada'); navigate('/'); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Cuenta</span><h1 className="font-head text-3xl font-semibold">Tu cuenta</h1></header>
      <form onSubmit={submit} className="card card--pad-lg grid gap-4">
        <Field label="Correo" hint={isAdmin ? 'Es el correo con el que entras al panel.' : 'Para cambiar tu correo, escríbenos.'} error={emailChanged ? emailError(email) : undefined}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={!isAdmin} autoComplete="email" inputMode="email" className={!isAdmin ? 'opacity-70' : ''} />
        </Field>
        {/* La contraseña nueva solo aparece si se pide: así el navegador no la rellena solo y cambiar el correo no toca la clave. */}
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={changePwd} onChange={(e) => { setChangePwd(e.target.checked); if (!e.target.checked) setNext(''); }} />
          Quiero cambiar mi contraseña
        </label>
        {changePwd && (
          <>
            <Field label="Contraseña actual" hint="Para confirmar que eres tú.">
              <PasswordInput value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
            </Field>
            <Field label="Contraseña nueva" hint="Mínimo 8 caracteres.">
              <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} autoComplete="off" />
            </Field>
          </>
        )}
        <button className="btn btn--primary btn--block mt-2" disabled={busy || !dirty}>{busy ? 'Guardando…' : 'Guardar'}</button>
      </form>

      {user?.role === 'junior' && (
        <>
          <section className="card border-danger/30">
            <p className="font-bold text-danger">Eliminar mi cuenta</p>
            <p className="mt-1 text-sm text-ink-2">Borra tu perfil, tus archivos, tus exámenes y tus contactos. No se puede deshacer.</p>
            <button type="button" className="btn btn--danger btn--sm mt-3" onClick={() => { setDelText(''); setDelOpen(true); }}><Trash2 size={16} /> Eliminar cuenta</button>
          </section>
          <Modal open={delOpen} onClose={() => setDelOpen(false)} title="¿Eliminar tu cuenta?">
            <p className="text-ink-2">Se borrarán todos tus datos y archivos de inmediato. Escribe <strong>ELIMINAR</strong> para confirmar.</p>
            <Input className="mt-3" value={delText} onChange={(e) => setDelText(e.target.value)} placeholder="ELIMINAR" autoFocus />
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn btn--ghost" onClick={() => setDelOpen(false)}>Cancelar</button>
              <button className="btn btn--danger" disabled={delText !== 'ELIMINAR'} onClick={removeAccount}>Eliminar definitivamente</button>
            </div>
          </Modal>
        </>
      )}
    </div>
  );
}
