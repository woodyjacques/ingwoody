import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum CreditReason {
  PURCHASE = 'purchase',
  CONTACT = 'contact',
  REFUND = 'refund',
  ADMIN = 'admin',
  /** Regalo al verificar el correo por primera vez. */
  WELCOME = 'welcome',
  /** Postulación de un junior a una vacante. */
  APPLICATION = 'application',
}

/** Libro mayor de créditos: cada movimiento con su motivo. El saldo vive en companies.credits o junior_profiles.credits. */
@Entity('credit_transactions')
export class CreditTransaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int', nullable: true })
  companyId: number | null;

  @Index()
  @Column({ type: 'int', nullable: true })
  juniorId: number | null;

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
