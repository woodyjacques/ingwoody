import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Una vista del perfil público. companyId se llena si quien mira es una empresa con sesión. */
@Entity('profile_views')
@Index(['profileId', 'companyId'])
export class ProfileView {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  profileId: number;

  @Column({ type: 'int', nullable: true })
  companyId: number | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ipHash: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
