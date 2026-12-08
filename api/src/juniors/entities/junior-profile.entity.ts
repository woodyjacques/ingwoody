import { Column, CreateDateColumn, Entity, Index, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ReviewStatus, ReviewedBy } from '../../reviews/review.types';

export enum JuniorLevel {
  INICIAL = 'inicial',
  EN_DESARROLLO = 'en_desarrollo',
  SOLIDO = 'solido',
  DESTACADO = 'destacado',
}

export const LEVEL_LABEL: Record<JuniorLevel, string> = {
  [JuniorLevel.INICIAL]: 'Inicial',
  [JuniorLevel.EN_DESARROLLO]: 'En desarrollo',
  [JuniorLevel.SOLIDO]: 'Sólido',
  [JuniorLevel.DESTACADO]: 'Destacado',
};

/** Puntaje 0-100 → nivel. */
export function levelFromScore(score: number): JuniorLevel {
  if (score >= 85) return JuniorLevel.DESTACADO;
  if (score >= 65) return JuniorLevel.SOLIDO;
  if (score >= 40) return JuniorLevel.EN_DESARROLLO;
  return JuniorLevel.INICIAL;
}

export interface CvSummary {
  stack: string[];
  experienceYears: number | null;
  experience: string;
  projects: string[];
  education: string;
  summary: string;
  suggestions: string[];
}

@Entity('junior_profiles')
export class JuniorProfile {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => User, (u) => u.junior, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: number;

  @Column({ type: 'varchar', length: 120 })
  fullName: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  slug: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  photoKey: string | null;

  @Index()
  @Column({ type: 'varchar', length: 60 })
  country: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  city: string | null;

  /** Tecnologías elegidas de la lista (ej. ["react","nestjs","mysql"]). */
  @Column({ type: 'simple-json' })
  stack: string[];

  @Column({ type: 'varchar', length: 255, nullable: true })
  stackOther: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  githubUrl: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  linkedinUrl: string | null;

  @Column({ type: 'text', nullable: true })
  bio: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  cvKey: string | null;

  @Column({ type: 'simple-json', nullable: true })
  cvSummary: CvSummary | null;

  /** Privado: solo para validar mayoría de edad. No se expone en ningún endpoint. */
  @Column({ type: 'date', select: false })
  birthDate: string;

  @Column({ type: 'boolean', default: true })
  speaksSpanish: boolean;

  /** false = el junior ocultó su perfil temporalmente. */
  @Column({ type: 'boolean', default: true })
  isPublic: boolean;

  @Column({ type: 'int', default: 0 })
  viewsCount: number;

  /** Créditos para postularse a vacantes (1 por postulación). */
  @Column({ type: 'int', default: 0 })
  credits: number;

  @Index()
  @Column({ type: 'int', nullable: true })
  score: number | null;

  @Index()
  @Column({ type: 'enum', enum: JuniorLevel, nullable: true })
  level: JuniorLevel | null;

  @Column({ type: 'datetime', nullable: true })
  lastExamAt: Date | null;

  /** Días de espera propios de este junior (null = el valor general de configuración). */
  @Column({ type: 'int', nullable: true })
  examCooldownDays: number | null;

  /** Excepción puntual: puede repetir a partir de esta fecha aunque no haya pasado la espera. Se borra al presentar. */
  @Column({ type: 'datetime', nullable: true })
  examRetakeAt: Date | null;

  /** Revisión del perfil (IA o admin). Solo los aprobados aparecen en búsquedas y pueden ser contactados. */
  @Index()
  @Column({ type: 'enum', enum: ReviewStatus, default: ReviewStatus.PENDING })
  reviewStatus: ReviewStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  reviewNote: string | null;

  @Column({ type: 'simple-json', nullable: true })
  reviewIssues: string[] | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  reviewedBy: ReviewedBy | null;

  @Column({ type: 'datetime', nullable: true })
  reviewedAt: Date | null;

  /** Huella del contenido revisado: si cambia, se vuelve a revisar. null = pendiente de revisar. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  reviewHash: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /** Perfil listo para ser público: datos mínimos + GitHub + examen hecho. */
  isComplete(): boolean {
    return Boolean(this.fullName && this.country && this.stack?.length && this.githubUrl && this.photoKey);
  }
}
