import { Column, CreateDateColumn, Entity, Index, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ReviewStatus, ReviewedBy } from '../../reviews/review.types';

export interface SearchFilters {
  stack?: string[];
  level?: string;
  country?: string;
}

@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => User, (u) => u.company, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: number;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 60 })
  country: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string | null;

  @Column({ type: 'varchar', length: 20 })
  size: string;

  @Column({ type: 'varchar', length: 80 })
  contactName: string;

  /** Logo en el bucket (carpeta logos/). */
  @Column({ type: 'varchar', length: 255, nullable: true })
  logoKey: string | null;

  /** Descripción corta que ven los juniors cuando la empresa los contacta. */
  @Column({ type: 'text', nullable: true })
  about: string | null;

  @Column({ type: 'int', default: 0 })
  credits: number;

  @Column({ type: 'simple-json', nullable: true })
  lastSearch: SearchFilters | null;

  /** Para no repetir el correo de "te quedaste sin créditos" en cada contacto. */
  @Column({ type: 'datetime', nullable: true })
  zeroCreditsEmailAt: Date | null;

  /** Revisión de la empresa (IA o admin). Solo las aprobadas pueden buscar, contactar y comprar créditos. */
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
}
