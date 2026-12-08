import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, AlertTriangle } from 'lucide-react';
import type { ProfileReview } from '../services/review';

/**
 * Aviso del estado de la revisión del perfil. Se muestra en el panel del junior y de la empresa.
 * Aprobado: no muestra nada salvo que se pida (compact). Pendiente: informa. Rechazado: lista qué corregir.
 */
export function ReviewBanner({ review, kind, showApproved = false }: { review: ProfileReview; kind: 'junior' | 'company'; showApproved?: boolean }) {
  const editTo = kind === 'junior' ? '/junior/perfil' : '/empresa/perfil';
  if (review.status === 'approved') {
    if (!showApproved) return null;
    return <p className="alert alert--info flex items-center gap-2"><BadgeCheck size={18} /> {kind === 'junior' ? 'Tu perfil está aprobado y visible para las empresas.' : 'Tu empresa está aprobada: puedes buscar y contactar candidatos.'}</p>;
  }
  if (review.status === 'rejected') {
    return (
      <div className="alert alert--danger">
        <p className="flex items-center gap-2 font-bold"><AlertTriangle size={18} /> {kind === 'junior' ? 'Tu perfil todavía no se publica' : 'Tu empresa todavía no está aprobada'}</p>
        {review.note && <p className="mt-1 text-sm">{review.note}</p>}
        {review.issues.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{review.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
        <p className="mt-2 text-sm">Corrige esos puntos y guarda: se revisa de nuevo en unos minutos. <Link to={editTo} className="font-bold underline">Editar</Link></p>
      </div>
    );
  }
  return (
    <div className="alert alert--warn">
      <p className="flex items-center gap-2 font-bold"><Clock size={18} /> {review.ready ? 'Tu perfil está en revisión' : kind === 'junior' ? 'Tu perfil aún no se envía a revisión' : 'Tu empresa aún no se envía a revisión'}</p>
      <p className="mt-1 text-sm">
        {review.note || (review.ready ? 'Suele tardar unos minutos.' : '')}{' '}
        {review.ready ? (kind === 'junior' ? 'Mientras tanto las empresas no te ven en las búsquedas.' : 'Mientras tanto no puedes buscar ni contactar candidatos.') : <Link to={editTo} className="font-bold underline">Completar</Link>}
      </p>
    </div>
  );
}
