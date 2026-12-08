import { useState } from 'react';
import toast from 'react-hot-toast';
import { Bot, Check, RefreshCw, X } from 'lucide-react';
import { errorMessage } from '../../services/api';
import { Input, Modal, fmtDate } from '../../components/ui';
import type { ProfileReview, ReviewStatus } from '../../services/review';
import { REVIEW_CHIP, REVIEW_LABEL } from '../../services/review';

/** Chip con el estado de la revisión (IA o admin). */
export function ReviewChip({ review }: { review: ProfileReview }) {
  const title = [review.note, review.reviewedAt ? `${review.reviewedBy === 'admin' ? 'Admin' : 'IA'} · ${fmtDate(review.reviewedAt, true)}` : null].filter(Boolean).join(' · ');
  return <span className={`chip ${REVIEW_CHIP[review.status]}`} title={title}>{review.status === 'pending' && !review.ready ? 'Perfil incompleto' : REVIEW_LABEL[review.status]}{review.reviewedBy === 'admin' && ' (admin)'}</span>;
}

/** Filtro por estado de revisión para las listas. */
export function ReviewFilter({ value, onChange }: { value: ReviewStatus | ''; onChange: (v: ReviewStatus | '') => void }) {
  return (
    <select className="input max-w-[180px]" value={value} onChange={(e) => onChange(e.target.value as ReviewStatus | '')} aria-label="Filtrar por revisión">
      <option value="">Toda revisión</option>
      <option value="pending">En revisión</option>
      <option value="approved">Aprobados</option>
      <option value="rejected">Rechazados</option>
    </select>
  );
}

/**
 * Botones para decidir a mano o volver a pasar la IA. `decide` y `rerun` devuelven la revisión nueva.
 * La decisión manual vale hasta que la persona cambie su perfil (entonces la IA lo revisa otra vez).
 */
export function ReviewActions({ review, decide, rerun, onChanged, compact = false }: {
  review: ProfileReview;
  decide: (status: 'approved' | 'rejected', note?: string) => Promise<ProfileReview>;
  rerun: () => Promise<ProfileReview>;
  onChanged: () => Promise<unknown> | void;
  compact?: boolean;
}) {
  const [reject, setReject] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<ProfileReview>, ok: (r: ProfileReview) => string) => {
    setBusy(true);
    try { const r = await fn(); toast.success(ok(r)); await onChanged(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const size = compact ? 'btn--sm' : '';
  return (
    <>
      {review.status !== 'approved' && <button className={`btn btn--primary ${size}`} disabled={busy} onClick={() => run(() => decide('approved'), () => 'Aprobado')}><Check size={16} /> Aprobar</button>}
      {review.status !== 'rejected' && <button className={`btn btn--ghost ${size} text-danger`} disabled={busy} onClick={() => { setNote(''); setReject(true); }}><X size={16} /> Rechazar</button>}
      <button className={`btn btn--soft ${size}`} disabled={busy || !review.ready} title={review.ready ? 'Pedir a la IA que lo revise de nuevo' : 'Faltan datos para revisar'} onClick={() => run(rerun, (r) => `IA: ${REVIEW_LABEL[r.status].toLowerCase()}`)}>{busy ? <RefreshCw size={16} className="animate-spin" /> : <Bot size={16} />} Revisar con IA</button>
      <Modal open={reject} onClose={() => setReject(false)} title="Rechazar perfil">
        <p className="text-sm text-ink-2">La persona recibirá un correo con este motivo y podrá corregir su perfil. Al guardar cambios, la IA lo revisa de nuevo.</p>
        <Input className="mt-3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Motivo (lo verá la persona)" maxLength={500} autoFocus />
        <div className="mt-4 flex justify-end gap-2"><button className="btn btn--ghost" onClick={() => setReject(false)}>Cancelar</button><button className="btn btn--danger" disabled={note.trim().length < 5} onClick={() => { setReject(false); void run(() => decide('rejected', note), () => 'Rechazado'); }}>Rechazar</button></div>
      </Modal>
    </>
  );
}

/** Nota y correcciones de la última revisión, para la ficha. */
export function ReviewSummary({ review }: { review: ProfileReview }) {
  if (!review.note && !review.issues.length) return null;
  return (
    <div className={`alert ${review.status === 'rejected' ? 'alert--danger' : review.status === 'approved' ? 'alert--info' : 'alert--warn'}`}>
      <p className="text-sm"><strong>{review.reviewedBy === 'admin' ? 'Nota del admin' : review.reviewedBy === 'ai' ? 'Revisión de la IA' : 'Revisión'}:</strong> {review.note}</p>
      {review.issues.length > 0 && <ul className="mt-1 list-disc pl-5 text-sm">{review.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
    </div>
  );
}
