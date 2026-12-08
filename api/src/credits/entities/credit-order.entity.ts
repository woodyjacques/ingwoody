import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { JuniorProfile } from '../../juniors/entities/junior-profile.entity';

export enum PaymentMethod {
  PAYPAL = 'paypal',
  /** Histórico: ya no se crean pedidos por transferencia. */
  MANUAL = 'manual',
}

export enum OrderStatus {
  PENDING = 'pending',
  PAID = 'paid',
  CANCELLED = 'cancelled',
}

@Entity('credit_orders')
export class CreditOrder {
  @PrimaryGeneratedColumn()
  id: number;

  /** Dueño: empresa o junior (uno de los dos). */
  @Index()
  @Column({ type: 'int', nullable: true })
  companyId: number | null;

  @ManyToOne(() => Company, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'companyId' })
  company: Company | null;

  @Index()
  @Column({ type: 'int', nullable: true })
  juniorId: number | null;

  @ManyToOne(() => JuniorProfile, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'juniorId' })
  junior: JuniorProfile | null;

  @Column({ type: 'int', nullable: true })
  packageId: number | null;

  @Column({ type: 'varchar', length: 60 })
  packageName: string;

  @Column({ type: 'int' })
  credits: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amountUsd: string;

  @Column({ type: 'enum', enum: PaymentMethod })
  method: PaymentMethod;

  @Index()
  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  /** Referencia visible para la empresa (ej. TAL-000012); también va como custom_id a PayPal. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  reference: string | null;

  @Index()
  @Column({ type: 'varchar', length: 64, nullable: true })
  paypalOrderId: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  paypalCaptureId: string | null;

  @Column({ type: 'datetime', nullable: true })
  paidAt: Date | null;

  @Column({ type: 'int', nullable: true })
  approvedByUserId: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
