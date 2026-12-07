import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('saved_candidates')
@Index(['companyId', 'juniorId'], { unique: true })
export class SavedCandidate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  companyId: number;

  @Column()
  juniorId: number;

  @CreateDateColumn()
  createdAt: Date;
}
