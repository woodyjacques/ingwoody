import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { JuniorProfile } from '../../juniors/entities/junior-profile.entity';

export enum ContactStatus {
  SENT = 'sent',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  NO_RESPONSE = 'no_response',
}

@Entity('contacts')
export class Contact {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  companyId: number;

  @ManyToOne(() => Company, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'companyId' })
  company: Company;

  @Index()
  @Column()
  juniorId: number;

  @ManyToOne(() => JuniorProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'juniorId' })
  junior: JuniorProfile;

  @Column({ type: 'text' })
  message: string;

  @Index()
  @Column({ type: 'enum', enum: ContactStatus, default: ContactStatus.SENT })
  status: ContactStatus;

  /** Token de los botones "Me interesa / No, gracias" del correo. */
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  token: string;

  @Column({ type: 'datetime' })
  expiresAt: Date;

  @Column({ type: 'datetime', nullable: true })
  reminderSentAt: Date | null;

  @Column({ type: 'datetime', nullable: true })
  respondedAt: Date | null;

  @Column({ type: 'boolean', default: false })
  refunded: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
