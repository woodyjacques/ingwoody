/** Estado de la revisión automática (IA) o manual (admin) de un perfil de junior o de empresa. */
export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ProfileReview {
  status: ReviewStatus;
  /** Explicación que se muestra a la persona (motivo de la IA o nota del admin). */
  note: string | null;
  /** Correcciones concretas cuando se rechaza. */
  issues: string[];
  reviewedBy: 'ai' | 'admin' | null;
  reviewedAt: string | null;
  /** false = todavía faltan datos para poder revisar. */
  ready: boolean;
}

export const REVIEW_LABEL: Record<ReviewStatus, string> = { pending: 'En revisión', approved: 'Aprobado', rejected: 'Rechazado' };
export const REVIEW_CHIP: Record<ReviewStatus, string> = { pending: 'chip--sand', approved: 'chip--ok', rejected: 'chip--danger' };
