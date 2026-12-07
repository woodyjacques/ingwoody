import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import toast from 'react-hot-toast';
import contactsService from '../services/contactsService';
import { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { PublicJunior } from '../services/publicService';
import { Field, Modal, Textarea } from './ui';

/** Botón "Contactar" para empresas (gasta 1 crédito). Se usa en el perfil público y en la búsqueda. */
export function ContactButton({ junior, compact = false, onDone }: { junior: PublicJunior; compact?: boolean; onDone?: (status: string) => void }) {
  const { user, refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState(`Hola ${junior.fullName.split(' ')[0]}, vimos tu perfil en Talento y nos gustaría conversar sobre una oportunidad para desarrollador junior. ¿Te interesa que te contemos más?`);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(junior.contactStatus ?? null);
  const credits = user?.company?.credits ?? 0;

  const send = async () => {
    setBusy(true);
    try {
      const res = await contactsService.create(junior.id, msg);
      toast.success(res.message || 'Mensaje enviado');
      setStatus('sent');
      setOpen(false);
      onDone?.('sent');
      await refresh();
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  if (status === 'sent') return <span className={`btn btn--soft ${compact ? 'btn--sm' : 'btn--block'}`} aria-disabled>Contacto enviado · esperando respuesta</span>;
  if (status === 'accepted') return <span className={`btn btn--soft ${compact ? 'btn--sm' : 'btn--block'}`} aria-disabled>Aceptó tu contacto</span>;

  return (
    <>
      <div className={compact ? '' : 'card text-center'}>
        {!compact && <p className="mb-3 text-sm text-muted">Tienes <strong className="text-ink">{credits}</strong> crédito{credits === 1 ? '' : 's'} de contacto.</p>}
        {credits > 0 ? (
          <button className={`btn btn--primary ${compact ? 'btn--sm' : 'btn--block'}`} onClick={() => setOpen(true)} disabled={junior.score === null}><Send size={16} /> Contactar</button>
        ) : (
          <Link to="/empresa/creditos" className={`btn btn--primary ${compact ? 'btn--sm' : 'btn--block'}`}>Comprar créditos para contactar</Link>
        )}
        {!compact && <p className="mt-2 text-xs text-muted">1 crédito por contacto. Si no responde en 48 h, se devuelve.</p>}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={`Mensaje para ${junior.fullName}`}>
        <p className="mb-4 text-sm text-ink-2">Le llegará por correo con dos botones: <strong>Me interesa</strong> y <strong>No, gracias</strong>. Si acepta, ambos reciben el correo del otro.</p>
        <Field label="Tu mensaje" hint={`${msg.length}/2000 · mínimo 30 caracteres`}><Textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} rows={6} /></Field>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button className="btn btn--ghost" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn btn--primary" onClick={send} disabled={busy || msg.trim().length < 30}>{busy ? 'Enviando…' : 'Enviar y usar 1 crédito'}</button>
        </div>
      </Modal>
    </>
  );
}
