import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Job } from './job.entity';
import { JuniorProfile } from '../../juniors/entities/junior-profile.entity';

export enum ApplicationStatus { SENT = 'sent', ACCEPTED = 'accepted', REJECTED = 'rejected', NO_RESPONSE = 'no_response' }
export const APPLICATION_LABEL: Record<ApplicationStatus, string> = { sent: 'Enviada', accepted: 'Aceptada', rejected: 'No seleccionada', no_response: 'Sin respuesta (crédito devuelto)' };

/** Postulación de un junior a una vacante (le cuesta 1 crédito). Una por junior y vacante. Aceptarla crea un contacto aceptado sin costo para la empresa; si la empresa no responde a tiempo, el crédito se devuelve. */
@Entity('job_applications')
@Index(['jobId', 'juniorId'], { unique: true })
export class JobApplication {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  jobId: number;

  @ManyToOne(() => Job, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'jobId' })
  job: Job;

  @Index()
  @Column()
  juniorId: number;

  @ManyToOne(() => JuniorProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'juniorId' })
  junior: JuniorProfile;

  @Column({ type: 'text' })
  message: string;

  @Index()
  @Column({ type: 'enum', enum: ApplicationStatus, default: ApplicationStatus.SENT })
  status: ApplicationStatus;

  /** Contacto creado al aceptar (con el crédito descontado). */
  @Column({ type: 'int', nullable: true })
  contactId: number | null;

  @Column({ type: 'datetime', nullable: true })
  respondedAt: Date | null;

  /** Si la empresa no responde antes, se cierra y se devuelve el crédito al junior. */
  @Column({ type: 'datetime', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'boolean', default: false })
  refunded: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
