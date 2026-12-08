import { Column, CreateDateColumn, Entity, Index, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { JuniorProfile } from '../../juniors/entities/junior-profile.entity';
import { Company } from '../../companies/entities/company.entity';

export enum UserRole {
  JUNIOR = 'junior',
  COMPANY = 'company',
  ADMIN = 'admin',
}

export enum UserStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 190, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ type: 'enum', enum: UserRole })
  role: UserRole;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  suspendedReason: string | null;

  @Column({ type: 'boolean', default: false })
  isVerified: boolean;

  @Index()
  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  verificationToken: string | null;

  @Column({ type: 'datetime', nullable: true, select: false })
  verificationExpires: Date | null;

  @Index()
  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  resetToken: string | null;

  @Column({ type: 'datetime', nullable: true, select: false })
  resetExpires: Date | null;

  @Column({ type: 'datetime', nullable: true })
  lastLoginAt: Date | null;

  /** Huella de la IP con la que se registró (para detectar cuentas repetidas). */
  @Index()
  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  signupIpHash: string | null;

  /** Cuándo recibió los créditos de bienvenida (null = todavía no). */
  @Column({ type: 'datetime', nullable: true })
  welcomeCreditsAt: Date | null;

  /** Señales de cuenta duplicada (texto para el admin). null = ninguna. */
  @Column({ type: 'simple-json', nullable: true })
  duplicateFlags: string[] | null;

  /** El admin revisó y descartó la alerta de duplicado: no se vuelve a comprobar. */
  @Column({ type: 'datetime', nullable: true })
  duplicateClearedAt: Date | null;

  @OneToOne(() => JuniorProfile, (p) => p.user)
  junior?: JuniorProfile | null;

  @OneToOne(() => Company, (c) => c.user)
  company?: Company | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
