import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Para quién es el paquete: empresas (contactos) o juniors (postulaciones). */
export type PackageAudience = 'company' | 'junior';

@Entity('credit_packages')
export class CreditPackage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 60 })
  name: string;

  @Column({ type: 'int' })
  credits: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  priceUsd: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Index()
  @Column({ type: 'enum', enum: ['company', 'junior'], default: 'company' })
  audience: PackageAudience;
}
