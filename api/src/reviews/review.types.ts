/** Estado de la revisión del perfil (junior o empresa). Solo los aprobados son visibles y pueden operar. */
export enum ReviewStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export type ReviewedBy = 'ai' | 'admin';

export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  [ReviewStatus.PENDING]: 'En revisión',
  [ReviewStatus.APPROVED]: 'Aprobado',
  [ReviewStatus.REJECTED]: 'Rechazado',
};

/** Lo que devuelve la IA al revisar un perfil. */
export interface ReviewVerdict {
  approved: boolean;
  /** 1-2 frases en segunda persona: por qué se aprobó o qué falla. Se muestra al usuario. */
  reason: string;
  /** Correcciones concretas (solo si se rechaza, máximo 3). */
  issues: string[];
}

/** Resumen de la revisión que ven el usuario y el admin. */
export interface ReviewView {
  status: ReviewStatus;
  note: string | null;
  issues: string[];
  reviewedBy: ReviewedBy | null;
  reviewedAt: Date | null;
  /** false = aún faltan datos para poder revisar el perfil. */
  ready: boolean;
}
