import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { ReviewStatus, ReviewedBy } from '../../reviews/review.types';

export enum JobModality { REMOTE = 'remote', HYBRID = 'hybrid', ONSITE = 'onsite' }
export enum JobType { FULL_TIME = 'full_time', PART_TIME = 'part_time', INTERNSHIP = 'internship', FREELANCE = 'freelance' }
export enum JobStatus { OPEN = 'open', CLOSED = 'closed' }

export const MODALITY_LABEL: Record<JobModality, string> = { remote: 'Remoto', hybrid: 'Híbrido', onsite: 'Presencial' };
export const JOB_TYPE_LABEL: Record<JobType, string> = { full_time: 'Tiempo completo', part_time: 'Medio tiempo', internship: 'Pasantía', freelance: 'Freelance' };

/** Vacante publicada por una empresa. Solo se ve si la revisión (IA o admin) la aprobó, está abierta y la empresa está aprobada. */
@Entity('jobs')
export class Job {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  companyId: number;

  @ManyToOne(() => Company, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'companyId' })
  company: Company;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  slug: string;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  /** Tecnologías pedidas (identificadores de la lista de stack). */
  @Column({ type: 'simple-json' })
  stack: string[];

  @Column({ type: 'enum', enum: JobModality })
  modality: JobModality;

  @Column({ type: 'enum', enum: JobType })
  type: JobType;

  /** null = cualquier país (típico en remoto). */
  @Column({ type: 'varchar', length: 60, nullable: true })
  country: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  city: string | null;

  /** Rango salarial mensual, opcional. */
  @Column({ type: 'int', nullable: true })
  salaryMin: number | null;

  @Column({ type: 'int', nullable: true })
  salaryMax: number | null;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  salaryCurrency: string;

  @Index()
  @Column({ type: 'enum', enum: JobStatus, default: JobStatus.OPEN })
  status: JobStatus;

  @Column({ type: 'datetime', nullable: true })
  closedAt: Date | null;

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

  @Column({ type: 'varchar', length: 64, nullable: true })
  reviewHash: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
