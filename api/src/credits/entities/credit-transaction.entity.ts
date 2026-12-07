import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum CreditReason {
  PURCHASE = 'purchase',
  CONTACT = 'contact',
  REFUND = 'refund',
  ADMIN = 'admin',
}

/** Libro mayor de créditos: cada movimiento con su motivo. El saldo vive en companies.credits. */
@Entity('credit_transactions')
export class CreditTransaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  companyId: number;

  @Column({ type: 'int' })
  delta: number;

  @Column({ type: 'int' })
  balanceAfter: number;

  @Column({ type: 'enum', enum: CreditReason })
  reason: CreditReason;

  /** id de la orden o del contacto relacionado. */
  @Column({ type: 'int', nullable: true })
  refId: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
