import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { JuniorProfile } from '../../juniors/entities/junior-profile.entity';

export enum RetakeOrderStatus {
  PENDING = 'pending',
  PAID = 'paid',
  CANCELLED = 'cancelled',
}

/** Pago (PayPal) de un junior para repetir el examen sin esperar la fecha. */
@Entity('exam_retake_orders')
export class ExamRetakeOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  juniorId: number;

  @ManyToOne(() => JuniorProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'juniorId' })
  junior: JuniorProfile;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amountUsd: string;

  @Index()
  @Column({ type: 'enum', enum: RetakeOrderStatus, default: RetakeOrderStatus.PENDING })
  status: RetakeOrderStatus;

  /** Referencia visible (REP-000012); también va como custom_id a PayPal. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  reference: string | null;

  @Index()
  @Column({ type: 'varchar', length: 64, nullable: true })
  paypalOrderId: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  paypalCaptureId: string | null;

  @Column({ type: 'datetime', nullable: true })
  paidAt: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
