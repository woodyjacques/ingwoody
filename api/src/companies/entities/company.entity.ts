import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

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

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
